/* Exportação da prescrição para .xlsx no modelo do hospital (A4 paisagem, logo, 6 colunas de horário).
 * Gerado inteiramente no aparelho; usa o empacotador ZIP de docx-export.js. */
(() => {
  "use strict";

  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const LOGO_BASE64 = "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";
  const LAST_TABLE_ROW_MIN = 22; // o modelo tem linhas de 6 a 22; cresce se houver mais itens
  const COLUMNS = [35.14, 7.57, 7.57, 9.86, 9.57, 9.14, 8.57, 9.14, 8.43, 8.57, 9.57]; // A..K

  const esc = value => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  const up = value => String(value ?? "").trim().toLocaleUpperCase("pt-BR");
  const colName = index => String.fromCharCode(65 + index);

  // Estilos (cellXfs): índice -> uso
  const S = { none: 0, hdrLeft: 1, hdrCenter: 2, hdrBig: 3, th: 4, thSmall: 5, tdLeft: 6, tdCenter: 7, sign: 8, plain: 9 };

  const STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="6">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="8"/><name val="Arial"/></font>' +
    '<font><sz val="6"/><name val="Arial"/></font>' +
    '<font><sz val="9"/><name val="Calibri"/></font>' +
    '<font><sz val="8"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="20"/><name val="Arial"/></font>' +
    '</fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="10">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" shrinkToFit="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" shrinkToFit="1"/></xf>' +
    '<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" shrinkToFit="1"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  const cell = (ref, text, style) => (text === "" || text == null)
    ? `<c r="${ref}" s="${style}"/>`
    : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(text)}</t></is></c>`;

  // Linha com todas as colunas A..K; "values" mapeia índice -> [texto, estilo]; o resto recebe a borda padrão.
  function row(number, values, { ht = null, fallback = S.tdCenter } = {}) {
    const cells = COLUMNS.map((_, index) => {
      const [text, style] = values[index] || ["", fallback];
      return cell(`${colName(index)}${number}`, text, style);
    }).join("");
    return `<row r="${number}"${ht ? ` ht="${ht}" customHeight="1"` : ""}>${cells}</row>`;
  }

  function tableRows(model) {
    const by = id => model.items.filter(item => item.block === id);
    const rows = [];

    const diet = by("dieta");
    (diet.length ? diet : [{ name: "", dose: "-", via: "", interval: "" }])
      .forEach(item => rows.push({ kind: "item", diet: true, item, ht: 24 }));
    const meds = by("medicacoes");
    meds.forEach(item => rows.push({ kind: "item", item }));
    const sos = by("sos");
    if (sos.length) {
      if (meds.length) rows.push({ kind: "blank", ht: 20.2 });
      sos.forEach(item => rows.push({ kind: "item", item }));
    }
    const care = by("cuidados");
    if (care.length) {
      if (meds.length || sos.length) rows.push({ kind: "blank", ht: 20.2 });
      care.forEach(item => rows.push({ kind: "item", item }));
    }
    while (rows.length < LAST_TABLE_ROW_MIN - 5) rows.push({ kind: "blank", ht: 20 });
    return rows;
  }

  function buildSheetXml(model) {
    const rows = [];
    const merges = [];

    rows.push(`<row r="1" ht="15" customHeight="1"/>`);

    // Cabeçalho (linhas 2 a 4)
    const idade = String(model.idade || "").trim();
    const idadeText = idade ? `IDADE: ${/^\d+$/.test(idade) ? `${idade} ANOS` : up(idade)}` : "IDADE:";
    const nomeText = `${up(model.nome)}${model.nome ? "      " : ""}${idadeText}`;

    rows.push(row(2, {
      2: [`SETOR: ${up(model.setor)}`, S.hdrLeft], 3: ["", S.hdrLeft], 4: ["", S.hdrLeft], 5: ["", S.hdrLeft], 6: ["", S.hdrLeft],
      7: [`DATA:  ${model.dateLabel}`, S.hdrCenter], 8: ["", S.hdrCenter], 9: ["", S.hdrCenter], 10: ["", S.hdrCenter]
    }, { ht: 15, fallback: S.none }));
    rows.push(row(3, {
      2: ["NOME:", S.hdrCenter], 3: ["", S.hdrCenter],
      4: [nomeText, S.hdrLeft], 5: ["", S.hdrLeft], 6: ["", S.hdrLeft], 7: ["", S.hdrLeft], 8: ["", S.hdrLeft], 9: ["", S.hdrLeft],
      10: [model.leito, S.hdrBig]
    }, { ht: 15, fallback: S.none }));
    rows.push(row(4, {
      2: [`ALERGIA: ${up(model.alergia)}`, S.hdrLeft], 3: ["", S.hdrLeft], 4: ["", S.hdrLeft], 5: ["", S.hdrLeft],
      6: [`PRONT: ${up(model.pront)}`.trim(), S.hdrLeft], 7: ["", S.hdrLeft], 8: ["", S.hdrLeft], 9: ["", S.hdrLeft],
      10: ["", S.hdrBig]
    }, { ht: 15, fallback: S.none }));
    merges.push("C2:G2", "H2:K2", "C3:D3", "E3:J3", "K3:K4", "C4:F4", "G4:J4");

    // Cabeçalho da tabela (linha 5)
    const horarios = [1, 2, 3, 4, 5, 6].map(n => [`${n}ºHORÁRIO+ NOME`, S.thSmall]);
    rows.push(row(5, {
      0: ["MEDICAÇÃO", S.th], 1: ["DOSE", S.th], 2: ["VIA", S.th], 3: ["", S.th], 4: ["INTERVALO", S.th],
      5: horarios[0], 6: horarios[1], 7: horarios[2], 8: horarios[3], 9: horarios[4], 10: horarios[5]
    }, { ht: 19.5 }));

    // Itens
    let current = 6;
    tableRows(model).forEach(entry => {
      if (entry.kind === "blank") {
        rows.push(row(current, {}, { ht: entry.ht }));
      } else {
        const { item } = entry;
        const values = {
          0: [up(item.name), S.tdLeft],
          1: [up(item.dose) || (entry.diet ? "-" : ""), S.tdCenter],
          2: [up(item.via), S.tdCenter],
          3: [up(item.interval), S.tdCenter],
          4: [entry.diet ? "-" : "", S.tdCenter]
        };
        rows.push(row(current, values, { ht: entry.ht || null }));
      }
      current += 1;
    });

    // Assinaturas
    rows.push(row(current, {
      0: ["MÉDICO(A): CARIMBO E ASSINATURA", S.sign], 1: ["", S.sign], 2: ["", S.sign], 3: ["", S.sign], 4: ["", S.sign],
      5: ["", S.sign],
      6: ["ENFERMEIRO(A): CARIMBO E ASSINATURA", S.sign], 7: ["", S.sign], 8: ["", S.sign], 9: ["", S.sign], 10: ["", S.sign]
    }, { ht: 36 }));
    merges.push(`A${current}:E${current}`, `G${current}:K${current}`);

    const cols = COLUMNS.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      `<dimension ref="A1:K${current}"/>` +
      '<sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      `<cols>${cols}</cols>` +
      `<sheetData>${rows.join("")}</sheetData>` +
      `<mergeCells count="${merges.length}">${merges.map(ref => `<mergeCell ref="${ref}"/>`).join("")}</mergeCells>` +
      '<printOptions horizontalCentered="1"/>' +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.4" header="0.3" footer="0.3"/>' +
      '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
      '<drawing r:id="rId1"/></worksheet>';
  }

  const DRAWING_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>38100</xdr:colOff><xdr:row>1</xdr:row><xdr:rowOff>19050</xdr:rowOff></xdr:from>' +
    '<xdr:ext cx="2352675" cy="533400"/>' +
    '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
    '<xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
    '<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2352675" cy="533400"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>' +
    '<xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';

  const STATIC_PARTS = {
    "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>',
    "_rels/.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="Prescrição" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    "xl/worksheets/_rels/sheet1.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>',
    "xl/drawings/_rels/drawing1.xml.rels": '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.jpg"/></Relationships>',
    "xl/styles.xml": STYLES_XML,
    "xl/drawings/drawing1.xml": DRAWING_XML
  };

  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function dateLabel(iso) {
    return /^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  }

  function createPrescriptionBlob(input) {
    const model = {
      setor: input.setor || "",
      dateLabel: dateLabel(input.date),
      nome: input.nome || "",
      idade: input.idade || "",
      pront: input.pront || "",
      leito: String(input.leito || ""),
      alergia: input.alergia || "",
      items: input.items || []
    };
    const encoder = new TextEncoder();
    const files = [
      ...Object.entries(STATIC_PARTS).map(([name, xml]) => ({ name, data: encoder.encode(xml) })),
      { name: "xl/worksheets/sheet1.xml", data: encoder.encode(buildSheetXml(model)) },
      { name: "xl/media/logo.jpg", data: base64ToBytes(LOGO_BASE64) }
    ];
    return window.DocxExport.zip(files, XLSX_MIME);
  }

  window.XlsxExport = { createPrescriptionBlob, mime: XLSX_MIME };
})();

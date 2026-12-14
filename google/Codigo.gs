/**
 * Charlas SSO - MDD → Google Sheets + Google Drive
 *
 * Qué hace:
 *  - Cada charla impartida queda como una fila en la hoja "Charlas".
 *  - Cada foto se guarda en Drive (carpeta "Charlas SSO - Fotos / Vuelta N")
 *    y su enlace queda en la misma fila.
 *  - Las faltas, permisos y vacaciones quedan en la hoja "Ausencias".
 *  - La lista de colaboradores queda en la hoja "Colaboradores".
 *  - La hoja "Cumplimiento" cuenta cuántas charlas dio cada colaborador.
 *  - Cada MDD dado (o no dado por cambio de representante) queda en la hoja "MDD".
 *  - Lee los PDF e imágenes de la carpeta "Charlas SSO - Documentos" en Drive
 *    (subcarpetas Charlas, MDD y Calendario) para que la página los muestre.
 *
 * Cómo instalarlo: ver los pasos en el mensaje de Claude.
 */

// Opcional: ID de una carpeta de Drive donde guardar las fotos.
// Si lo dejas vacío, el script crea la carpeta "Charlas SSO - Fotos".
const CARPETA_ID = "";
// Carpeta principal en Drive: "Charlas SSO - MDD"
const RAIZ_ID = "1Nh8-3Qd8vMyhP3U6P85QF51Ru7eRHzQs";
function sub_(nombre) {
  const r = DriveApp.getFolderById(RAIZ_ID);
  const it = r.getFoldersByName(nombre);
  return it.hasNext() ? it.next() : r.createFolder(nombre);
}

// Opcional: ID de la carpeta de documentos. Si lo dejas vacío, el script
// crea "Charlas SSO - Documentos" con las subcarpetas Charlas, MDD y Calendario.
const DOCS_ID = "";
const SUBCARPETAS = ["Charlas", "MDD", "Calendario", "Turnos"];

const HOJAS = {
  Charlas: ["ID", "Fecha", "Vuelta", "N° charla", "Tema", "Colaborador", "Área", "Tipo", "Origen", "Tiene foto", "Foto (enlace)", "ID foto", "Actualizado", "Lugar"],
  Ausencias: ["ID", "Colaborador", "Motivo", "Desde", "Hasta", "Días", "Estado", "Actualizado"],
  Colaboradores: ["Colaborador", "Activo", "Actualizado"],
  MDD: ["ID", "Semana", "Periodo", "Tema SSO", "Tema Liderazgo", "Representante", "Estado", "Fecha registro", "Actualizado"],
  Compromisos: ["ID", "Fecha charla", "Grupo", "N° charla", "Tema", "Compromiso", "Responsable", "Revisar el", "Estado", "Veces reprogramado", "Fecha cumplido", "Tiene foto", "Foto mejora (enlace)", "ID foto", "Actualizado"],
  Puntos: ["ID", "Fecha", "Semana", "Colaborador", "Motivo", "Puntos", "Actualizado"]
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    prepararHojas_(ss);
    switch (d.accion) {
      case "charla": guardarCharla_(ss, d); break;
      case "foto": guardarCharla_(ss, d); guardarFoto_(ss, d); break;
      case "quitarFoto": quitarFoto_(ss, d.id); break;
      case "quitarCharla": borrarFila_(ss.getSheetByName("Charlas"), d.id); break;
      case "ausencia": guardarAusencia_(ss, d); break;
      case "quitarAusencia": marcarAusenciaQuitada_(ss, d.id); break;
      case "colaboradores": guardarColaboradores_(ss, d.lista || []); break;
      case "mdd": guardarMdd_(ss, d); break;
      case "quitarMdd": borrarFila_(ss.getSheetByName("MDD"), d.id); break;
      case "doc": guardarDoc_(d.path, d.data); return respuesta_({ ok: true });
      case "docDel": borrarDoc_(d.path); return respuesta_({ ok: true });
      case "compromiso": guardarCompromiso_(ss, d); break;
      case "punto": guardarPunto_(ss, d); break;
      case "quitarPunto": borrarFila_(ss.getSheetByName("Puntos"), d.id); break;
    }
    return respuesta_({ ok: true });
  } catch (err) {
    return respuesta_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.accion === "docs") return respuesta_({ ok: true, archivos: listarDocumentos_() });
    if (p.accion === "doc") return respuesta_(leerDoc_(p.path));
    if (p.accion === "archivo") return respuesta_(leerDocumento_(p.id));
    return respuesta_({ ok: true, mensaje: "El script de Charlas SSO está funcionando.", carpeta: carpetaDocs_().raiz.getUrl() });
  } catch (err) {
    return respuesta_({ ok: false, error: String(err) });
  }
}

/* ---------- Documentos (Drive) ---------- */
function carpetaDocs_() {
  let raiz;
  if (DOCS_ID) raiz = DriveApp.getFolderById(DOCS_ID);
  else {
    raiz = sub_("Documentos");
  }
  const subs = {};
  SUBCARPETAS.forEach(n => {
    const it = raiz.getFoldersByName(n);
    subs[n] = it.hasNext() ? it.next() : raiz.createFolder(n);
  });
  return { raiz, subs };
}

function listarDocumentos_() {
  const c = carpetaDocs_();
  const out = [];
  SUBCARPETAS.forEach(n => {
    const it = c.subs[n].getFiles();
    while (it.hasNext()) {
      const f = it.next();
      const m = f.getMimeType();
      if (m === MimeType.PDF || m.indexOf("image/") === 0 || m.indexOf("spreadsheetml") >= 0 || m === "application/vnd.ms-excel") {
        out.push({ id: f.getId(), nombre: f.getName(), carpeta: n, mime: m, tamano: f.getSize(), modificado: f.getLastUpdated().toISOString() });
      }
    }
  });
  return out;
}

function leerDocumento_(id) {
  const c = carpetaDocs_();
  const f = DriveApp.getFileById(id);
  const padres = f.getParents();
  let permitido = false;
  const ids = SUBCARPETAS.map(n => c.subs[n].getId());
  while (padres.hasNext()) if (ids.indexOf(padres.next().getId()) >= 0) permitido = true;
  if (!permitido) return { ok: false, error: "Ese archivo no está en la carpeta de documentos." };
  return { ok: true, nombre: f.getName(), mime: f.getMimeType(), data: Utilities.base64Encode(f.getBlob().getBytes()) };
}

/** Ejecútala una vez desde el editor para crear las carpetas y ver el enlace. */
function instalar() {
  const c = carpetaDocs_();
  prepararHojas_(SpreadsheetApp.getActiveSpreadsheet());
  Logger.log("Carpeta de documentos: " + c.raiz.getUrl());
}

/* ---------- MDD ---------- */
function guardarMdd_(ss, d) {
  const sh = ss.getSheetByName("MDD");
  const valores = [d.id, aFecha_(d.semana), d.periodo || "", d.sso || "", d.lid || "", titulo_(d.representante), d.estado || "", aFecha_(d.fecha), new Date()];
  const fila = buscarFila_(sh, d.id);
  if (fila) sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
  else sh.appendRow(valores);
}

/* ---------- Charlas ---------- */
function guardarCharla_(ss, d) {
  const sh = ss.getSheetByName("Charlas");
  const fila = buscarFila_(sh, d.id);
  const actual = fila ? sh.getRange(fila, 1, 1, HOJAS.Charlas.length).getValues()[0] : null;
  const valores = [
    d.id,
    aFecha_(d.fecha),
    Number(d.vuelta) || "",
    Number(d.n) || "",
    d.tema || "",
    titulo_(d.colaborador),
    d.area || "",
    tipoTexto_(d.tipo),
    d.origen || "App",
    actual ? actual[9] : "No",
    actual ? actual[10] : "",
    actual ? actual[11] : "",
    new Date(),
    d.lugar || (actual ? actual[13] : "")
  ];
  if (fila) sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
  else sh.appendRow(valores);
}

function guardarFoto_(ss, d) {
  if (!d.foto) return;
  const sh = ss.getSheetByName("Charlas");
  const fila = buscarFila_(sh, d.id);
  if (!fila) return;
  const anterior = sh.getRange(fila, 12).getValue();
  if (anterior) { try { DriveApp.getFileById(anterior).setTrashed(true); } catch (e) {} }

  const partes = String(d.foto).split(",");
  const tipo = (partes[0].match(/data:(.*?);/) || [])[1] || "image/jpeg";
  const bytes = Utilities.base64Decode(partes[1] || partes[0]);
  const nombre = d.archivo || ("charla-" + d.n + "-" + d.fecha + ".jpg");
  const archivo = carpetaVuelta_(d.vuelta).createFile(Utilities.newBlob(bytes, tipo, nombre));

  sh.getRange(fila, 10, 1, 4).setValues([["Sí", archivo.getUrl(), archivo.getId(), new Date()]]);
}

function quitarFoto_(ss, id) {
  const sh = ss.getSheetByName("Charlas");
  const fila = buscarFila_(sh, id);
  if (!fila) return;
  const idFoto = sh.getRange(fila, 12).getValue();
  if (idFoto) { try { DriveApp.getFileById(idFoto).setTrashed(true); } catch (e) {} }
  sh.getRange(fila, 10, 1, 4).setValues([["No", "", "", new Date()]]);
}

/* ---------- Datos compartidos: todos los teléfonos ven lo mismo ---------- */
function carpetaDatos_() {
  return sub_("Datos (no borrar)");
}
function archivoDoc_(path) {
  const nombre = String(path || "").replace(/[^\w.-]+/g, "__") + ".json";
  const it = carpetaDatos_().getFilesByName(nombre);
  return { nombre: nombre, archivo: it.hasNext() ? it.next() : null };
}
function leerDoc_(path) {
  if (!path) return { ok: false, error: "falta path" };
  const a = archivoDoc_(path);
  if (!a.archivo) return { ok: true, exists: false };
  return { ok: true, exists: true, data: JSON.parse(a.archivo.getBlob().getDataAsString("UTF-8")), ts: a.archivo.getLastUpdated().getTime() };
}
function guardarDoc_(path, data) {
  if (!path) return;
  const a = archivoDoc_(path);
  if (a.archivo && data && data._ts) {
    try { const prev = JSON.parse(a.archivo.getBlob().getDataAsString("UTF-8")); if (prev && prev._ts && prev._ts > data._ts) return; } catch (e) {}
  }
  const texto = JSON.stringify(data);
  if (a.archivo) a.archivo.setContent(texto);
  else carpetaDatos_().createFile(a.nombre, texto, "application/json");
}
function borrarDoc_(path) {
  const a = archivoDoc_(path);
  if (a.archivo) a.archivo.setTrashed(true);
}

/* ---------- Compromisos y puntos ---------- */
function guardarCompromiso_(ss, d) {
  const sh = ss.getSheetByName("Compromisos");
  const fila = buscarFila_(sh, d.id);
  const actual = fila ? sh.getRange(fila, 1, 1, HOJAS.Compromisos.length).getValues()[0] : null;
  let foto = actual ? [actual[11], actual[12], actual[13]] : ["No", "", ""];
  if (d.foto) {
    if (foto[2]) { try { DriveApp.getFileById(foto[2]).setTrashed(true); } catch (e) {} }
    const partes = String(d.foto).split(",");
    const tipo = (partes[0].match(/data:(.*?);/) || [])[1] || "image/jpeg";
    const archivo = carpetaMejoras_().createFile(Utilities.newBlob(Utilities.base64Decode(partes[1] || partes[0]), tipo, d.archivo || ("mejora-" + d.id + ".jpg")));
    foto = ["Sí", archivo.getUrl(), archivo.getId()];
  }
  const valores = [d.id, aFecha_(d.fecha), d.grupo || "", Number(d.n) || "", d.tema || "", d.que || "", d.quien || "",
    aFecha_(d.para), d.estado || "Pendiente", Number(d.intentos) || 0, aFecha_(d.cierre), foto[0], foto[1], foto[2], new Date()];
  if (fila) sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
  else sh.appendRow(valores);
}

function guardarPunto_(ss, d) {
  const sh = ss.getSheetByName("Puntos");
  if (buscarFila_(sh, d.id)) return;
  sh.appendRow([d.id, aFecha_(d.fecha), aFecha_(d.semana), titulo_(d.colaborador), d.motivo || "", 1, new Date()]);
}

function carpetaMejoras_() {
  const raiz = carpetaVuelta_(1).getParents().next();
  const it = raiz.getFoldersByName("Mejoras (compromisos cumplidos)");
  return it.hasNext() ? it.next() : raiz.createFolder("Mejoras (compromisos cumplidos)");
}

/* ---------- Ausencias ---------- */
function guardarAusencia_(ss, d) {
  const sh = ss.getSheetByName("Ausencias");
  const desde = aFecha_(d.desde), hasta = aFecha_(d.hasta);
  const dias = (desde instanceof Date && hasta instanceof Date) ? Math.round((hasta - desde) / 86400000) + 1 : "";
  const valores = [d.id, titulo_(d.colaborador), d.motivo || "", desde, hasta, dias, "Activa", new Date()];
  const fila = buscarFila_(sh, d.id);
  if (fila) sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
  else sh.appendRow(valores);
}

function marcarAusenciaQuitada_(ss, id) {
  const sh = ss.getSheetByName("Ausencias");
  const fila = buscarFila_(sh, id);
  if (fila) sh.getRange(fila, 7, 1, 2).setValues([["Quitada", new Date()]]);
}

/* ---------- Colaboradores ---------- */
function guardarColaboradores_(ss, lista) {
  const sh = ss.getSheetByName("Colaboradores");
  const activos = lista.map(titulo_);
  const n = sh.getLastRow();
  const existentes = n > 1 ? sh.getRange(2, 1, n - 1, 1).getValues().map(r => r[0]) : [];
  const ahora = new Date();
  existentes.forEach((nombre, i) => {
    sh.getRange(i + 2, 2, 1, 2).setValues([[activos.indexOf(nombre) >= 0 ? "Sí" : "No", ahora]]);
  });
  activos.forEach(nombre => {
    if (existentes.indexOf(nombre) < 0) sh.appendRow([nombre, "Sí", ahora]);
  });
}

/* ---------- Utilidades ---------- */
function prepararHojas_(ss) {
  Object.keys(HOJAS).forEach(nombre => {
    let sh = ss.getSheetByName(nombre);
    if (!sh) sh = ss.insertSheet(nombre);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HOJAS[nombre]);
      sh.getRange(1, 1, 1, HOJAS[nombre].length).setFontWeight("bold").setBackground("#1E3260").setFontColor("#FFFFFF");
      sh.setFrozenRows(1);
    }
  });
  if (!ss.getSheetByName("Cumplimiento")) {
    const c = ss.insertSheet("Cumplimiento");
    c.getRange("A1").setFormula(
      "=QUERY(Charlas!A:M,\"select F, count(A) where H starts with 'Charla' group by F order by count(A) desc label F 'Colaborador', count(A) 'Charlas dadas'\",1)"
    );
  }
}

function buscarFila_(sh, id) {
  if (!id) return 0;
  const n = sh.getLastRow();
  if (n < 2) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

function borrarFila_(sh, id) {
  const fila = buscarFila_(sh, id);
  if (!fila) return;
  const idFoto = sh.getRange(fila, 12).getValue();
  if (idFoto) { try { DriveApp.getFileById(idFoto).setTrashed(true); } catch (e) {} }
  sh.deleteRow(fila);
}

function carpetaVuelta_(vuelta) {
  let raiz;
  if (CARPETA_ID) raiz = DriveApp.getFolderById(CARPETA_ID);
  else {
    raiz = sub_("Fotos");
  }
  const nombre = "Vuelta " + (vuelta || 1);
  const it2 = raiz.getFoldersByName(nombre);
  return it2.hasNext() ? it2.next() : raiz.createFolder(nombre);
}

function aFecha_(s) {
  if (!s) return "";
  const p = String(s).split("-");
  if (p.length !== 3) return s;
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function titulo_(s) {
  return String(s || "").toLowerCase().split(" ").map(w =>
    ["de", "del", "la", "los"].indexOf(w) >= 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)
  ).join(" ");
}

function tipoTexto_(t) {
  return { charla: "Charla", repaso: "Repaso", reposicion: "Reposición", noche: "Charla (turno de noche)" }[t] || "Charla";
}

function respuesta_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

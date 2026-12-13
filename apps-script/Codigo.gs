/**
 * Gran rifa "Juntos es Navidad": registro de boletos y sorteo.
 *
 * Este código va en una hoja de Google NUEVA (no en la de la despensa).
 * Los pasos completos están en el README.md del proyecto. Resumen:
 *  1. Hoja nueva > Extensiones > Apps Script > borra lo que venga y pega este código.
 *  2. Arriba elige la función "configurar" y dale "Ejecutar" (acepta los permisos).
 *     Se crean las pestañas Boletos, Sorteos y Ajustes. En Ajustes queda tu clave.
 *  3. Implementar > Nueva implementación > Aplicación web
 *     (Ejecutar como: Yo · Quién tiene acceso: Cualquier persona).
 *  4. Copia la URL que termina en /exec y pégala en config.js.
 *
 * Si después cambias este código, la página NO lo ve hasta que publiques una
 * versión nueva: Implementar > Gestionar implementaciones > ✏️ > Versión: Nueva versión.
 */

const HOJA_BOLETOS = 'Boletos';
const HOJA_SORTEOS = 'Sorteos';
const HOJA_AJUSTES = 'Ajustes';

/* ---------- se ejecuta una vez a mano ---------- */
function configurar() {
  hojaBoletos_();
  hojaSorteos_();
  const aj = hojaAjustes_();
  let clave = String(aj.getRange('B1').getValue()).trim();
  if (!clave) {
    clave = claveNueva_();
    aj.getRange('B1').setValue(clave);
  }
  Logger.log('¡Listo! Tu clave de acceso es: ' + clave + '  (también está en la pestaña Ajustes).');
}

/* ---------- pestañas ---------- */
function libro_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function hoja_(nombre, encabezados, anchos) {
  const ss = libro_();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, encabezados.length).setValues([encabezados]).setFontWeight('bold');
    sh.setFrozenRows(1);
    anchos.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }
  return sh;
}

function hojaBoletos_() {
  const sh = hoja_(HOJA_BOLETOS, ['Número', 'Nombre', 'Teléfono', 'Fecha de registro', 'ID (no editar)'], [90, 240, 140, 170, 120]);
  sh.getRange('C:C').setNumberFormat('@');            // teléfonos como texto
  sh.getRange('D:D').setNumberFormat('dd/MM/yyyy HH:mm');
  return sh;
}

function hojaSorteos_() {
  const sh = hoja_(HOJA_SORTEOS, ['Fecha del sorteo', 'Número', 'Nombre', 'Teléfono'], [170, 90, 240, 140]);
  sh.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
  sh.getRange('D:D').setNumberFormat('@');
  return sh;
}

function hojaAjustes_() {
  const ss = libro_();
  let sh = ss.getSheetByName(HOJA_AJUSTES);
  if (!sh) {
    sh = ss.insertSheet(HOJA_AJUSTES);
    sh.getRange('A1').setValue('Clave de acceso').setFontWeight('bold');
    sh.getRange('A3').setValue('Esta es la clave que pide la página. Puedes cambiarla cuando quieras (mínimo 4 caracteres). No la compartas fuera del equipo.');
    sh.getRange('A3').setFontColor('#666666');
    sh.setColumnWidth(1, 160);
    sh.setColumnWidth(2, 160);
  }
  return sh;
}

/* ---------- lectura ---------- */
function boletos_(sh) {
  const ultima = sh.getLastRow();
  if (ultima < 2) return [];
  return sh.getRange(2, 1, ultima - 1, 5).getValues()
    .map(function (r) {
      return {
        numero: parseInt(String(r[0]).replace(/\D/g, ''), 10),
        nombre: String(r[1]).trim(),
        telefono: String(r[2]).replace(/\D/g, ''),
        fecha: r[3] instanceof Date ? r[3].toISOString() : String(r[3] || ''),
        id: String(r[4] || '')
      };
    })
    .filter(function (b) { return b.numero > 0 && b.nombre; });
}

function sorteos_(sh) {
  const ultima = sh.getLastRow();
  if (ultima < 2) return [];
  return sh.getRange(2, 1, ultima - 1, 4).getValues()
    .map(function (r) {
      return {
        fecha: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
        numero: parseInt(String(r[1]).replace(/\D/g, ''), 10),
        nombre: String(r[2]).trim(),
        telefono: String(r[3]).replace(/\D/g, '')
      };
    })
    .filter(function (s) { return s.numero > 0; });
}

function publico_(b) {
  return { numero: b.numero, nombre: b.nombre, telefono: b.telefono, fecha: b.fecha };
}

// Agrega la lista completa a la respuesta para que la página quede al día.
function estado_(obj) {
  obj.boletos = boletos_(hojaBoletos_()).map(publico_);
  obj.sorteos = sorteos_(hojaSorteos_());
  return obj;
}

/* ---------- acciones ---------- */
function registrar_(d) {
  const sh = hojaBoletos_();
  const lista = boletos_(sh);

  // Si la página reintenta el mismo registro (por mala señal), no se duplica.
  const id = String(d.id || '').slice(0, 40);
  if (id) {
    const ya = lista.filter(function (b) { return b.id === id; })[0];
    if (ya) return estado_({ ok: true, boleto: publico_(ya), repetido: true });
  }

  const nombre = limpiar_(d.nombre, 60);
  if (nombre.replace(/^'/, '').length < 2) return { ok: false, error: 'falta_nombre' };
  const tel = String(d.telefono || '').replace(/\D/g, '');
  if (tel.length < 8 || tel.length > 15) return { ok: false, error: 'telefono' };

  const max = Math.max(0, parseInt(d.max, 10) || 0);
  const usados = {};
  lista.forEach(function (b) { usados[b.numero] = b; });

  let num;
  const pedido = String(d.numero == null ? '' : d.numero).replace(/\D/g, '');
  if (pedido) {
    num = parseInt(pedido, 10);
    if (!(num >= 1) || (max && num > max)) return { ok: false, error: 'numero_invalido', max: max };
    if (usados[num]) return estado_({ ok: false, error: 'numero_ocupado', numero: num, de: usados[num].nombre });
  } else {
    num = 1;
    while (usados[num]) num++;
    if (max && num > max) return estado_({ ok: false, error: 'agotados' });
  }

  const fecha = new Date();
  sh.getRange(sh.getLastRow() + 1, 1, 1, 5).setValues([[num, nombre, tel, fecha, id]]);
  SpreadsheetApp.flush();
  return estado_({
    ok: true,
    boleto: { numero: num, nombre: nombre.replace(/^'/, ''), telefono: tel, fecha: fecha.toISOString() }
  });
}

function sortear_() {
  const lista = boletos_(hojaBoletos_());
  if (!lista.length) return { ok: false, error: 'sin_boletos' };
  const shS = hojaSorteos_();
  const ganados = {};
  sorteos_(shS).forEach(function (s) { ganados[s.numero] = true; });
  const libres = lista.filter(function (b) { return !ganados[b.numero]; });
  if (!libres.length) return estado_({ ok: false, error: 'todos_ganaron' });

  const g = libres[Math.floor(Math.random() * libres.length)];
  const fecha = new Date();
  shS.getRange(shS.getLastRow() + 1, 1, 1, 4).setValues([[fecha, g.numero, g.nombre, g.telefono]]);
  SpreadsheetApp.flush();
  return estado_({
    ok: true,
    ganador: { numero: g.numero, nombre: g.nombre, telefono: g.telefono, fecha: fecha.toISOString() }
  });
}

/* ---------- entrada web ---------- */
function doGet() {
  // Sirve para comprobar que la URL funciona. No regresa datos de nadie.
  return json_({ ok: true, app: 'rifa-juntos-es-navidad', mensaje: 'La hoja está conectada. Usa la página para registrar boletos.' });
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'error_servidor' });
  }

  const real = claveReal_();
  if (!real) return json_({ ok: false, error: 'sin_clave' });
  if (String(d.clave || '') !== real) {
    Utilities.sleep(800); // frena a quien intente adivinar la clave
    return json_({ ok: false, error: 'clave' });
  }

  try {
    if (d.accion === 'lista') return json_(estado_({ ok: true }));
    if (d.accion === 'registrar') return conCandado_(function () { return registrar_(d); });
    if (d.accion === 'sortear') return conCandado_(function () { return sortear_(); });
    return json_({ ok: false, error: 'accion' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'error_servidor' });
  }
}

// Solo una persona a la vez puede registrar o sortear: así nunca se repite un número.
function conCandado_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return json_({ ok: false, error: 'ocupado' });
  try {
    return json_(fn());
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'error_servidor' });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- utilidades ---------- */
function claveReal_() {
  const v = String(hojaAjustes_().getRange('B1').getValue()).trim();
  return v.length >= 4 ? v : '';
}

function claveNueva_() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para no confundir
  let c = '';
  for (let i = 0; i < 6; i++) c += letras.charAt(Math.floor(Math.random() * letras.length));
  return c;
}

function limpiar_(texto, max) {
  let t = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t; // evita que se interprete como fórmula
  return t;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

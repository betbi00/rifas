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
const CLAVE_MINIMO = 8;

/* ---------- se ejecuta a mano (se puede repetir sin perder nada) ---------- */
function configurar() {
  crearPestana_(HOJA_BOLETOS, ['Número', 'Nombre', 'Teléfono', 'Fecha de registro', 'ID (no editar)'],
    [90, 240, 140, 170, 120], { C: '@', D: 'dd/MM/yyyy HH:mm', E: '@' });
  crearPestana_(HOJA_SORTEOS, ['Fecha del sorteo', 'Número', 'Nombre', 'Teléfono', 'ID (no editar)'],
    [170, 90, 240, 140, 120], { A: 'dd/MM/yyyy HH:mm', D: '@', E: '@' });

  const aj = crearAjustes_();
  const celda = aj.getRange('B1');
  celda.setNumberFormat('@'); // la clave siempre como texto (no se pierden ceros ni se vuelve fecha)
  let clave = claveReal_();
  if (!clave) {
    if (String(celda.getDisplayValue()).trim()) {
      Logger.log('La clave que estaba en Ajustes!B1 no sirve (mínimo ' + CLAVE_MINIMO + ' caracteres y no solo números). Puse una nueva.');
    }
    clave = claveNueva_();
    celda.setValue(clave);
  }
  Logger.log('¡Listo! Tu clave de acceso es: ' + clave + '  (también está en la pestaña Ajustes, celda B1).');
}

/* ---------- pestañas ---------- */
function libro_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function crearPestana_(nombre, encabezados, anchos, formatos) {
  const ss = libro_();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, encabezados.length).setValues([encabezados]).setFontWeight('bold');
    sh.setFrozenRows(1);
    anchos.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  }
  // Formato de columnas: solo aquí (una vez), no en cada petición.
  Object.keys(formatos).forEach(function (col) {
    sh.getRange(col + '2:' + col).setNumberFormat(formatos[col]);
  });
  // La versión anterior de Sorteos tenía 4 columnas: agrega el encabezado del ID si falta.
  if (sh.getRange(1, encabezados.length).getValue() === '') {
    sh.getRange(1, encabezados.length).setValue(encabezados[encabezados.length - 1]).setFontWeight('bold');
  }
  return sh;
}

function crearAjustes_() {
  const ss = libro_();
  let sh = ss.getSheetByName(HOJA_AJUSTES);
  if (!sh) {
    sh = ss.insertSheet(HOJA_AJUSTES);
    sh.getRange('A1').setValue('Clave de acceso').setFontWeight('bold');
    sh.getRange('A3').setValue(
      'Esta es la clave que pide la página. Puedes cambiarla cuando quieras: usa al menos ' + CLAVE_MINIMO +
      ' letras y números (no fechas, no solo números). No importan mayúsculas o minúsculas. ' +
      'No la compartas fuera del equipo.').setFontColor('#666666');
    sh.setColumnWidth(1, 160);
    sh.setColumnWidth(2, 160);
  }
  return sh;
}

// Las peticiones de la página NUNCA crean pestañas: si alguien renombra o borra
// "Boletos" o "Sorteos", se avisa en vez de empezar una lista vacía.
function pestana_(nombre) {
  return libro_().getSheetByName(nombre);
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
  return sh.getRange(2, 1, ultima - 1, 5).getValues()
    .map(function (r) {
      return {
        fecha: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
        numero: parseInt(String(r[1]).replace(/\D/g, ''), 10),
        nombre: String(r[2]).trim(),
        telefono: String(r[3]).replace(/\D/g, ''),
        id: String(r[4] || '')
      };
    })
    .filter(function (s) { return s.numero > 0; });
}

function publico_(b) {
  return { numero: b.numero, nombre: b.nombre, telefono: b.telefono, fecha: b.fecha };
}

// Agrega la lista completa a la respuesta para que la página quede al día.
function estado_(obj) {
  obj.boletos = boletos_(pestana_(HOJA_BOLETOS)).map(publico_);
  obj.sorteos = sorteos_(pestana_(HOJA_SORTEOS)).map(publico_);
  return obj;
}

// Escribe una fila al final; si la pestaña ya no tiene filas libres, agrega más.
function agregarFila_(sh, valores) {
  const fila = sh.getLastRow() + 1;
  if (fila > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
  sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
  SpreadsheetApp.flush();
}

/* ---------- acciones ---------- */
function registrar_(d) {
  const sh = pestana_(HOJA_BOLETOS);
  const lista = boletos_(sh);

  // Si la página reintenta el mismo registro (por mala señal), no se duplica.
  const id = limpiarId_(d.id);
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
  agregarFila_(sh, [num, nombre, tel, fecha, id]);
  return estado_({
    ok: true,
    boleto: { numero: num, nombre: nombre.replace(/^'/, ''), telefono: tel, fecha: fecha.toISOString() }
  });
}

function sortear_(d) {
  const shS = pestana_(HOJA_SORTEOS);
  const hechos = sorteos_(shS);

  // Si la página reintenta el mismo sorteo (se perdió la respuesta), devuelve el
  // ganador que ya se eligió en vez de elegir y guardar otro.
  const id = limpiarId_(d.id);
  if (id) {
    const ya = hechos.filter(function (s) { return s.id === id; })[0];
    if (ya) return estado_({ ok: true, ganador: publico_(ya), repetido: true });
  }

  const lista = boletos_(pestana_(HOJA_BOLETOS));
  if (!lista.length) return { ok: false, error: 'sin_boletos' };
  const ganados = {};
  hechos.forEach(function (s) { ganados[s.numero] = true; });
  const libres = lista.filter(function (b) { return !ganados[b.numero]; });
  if (!libres.length) return estado_({ ok: false, error: 'todos_ganaron' });

  const g = libres[Math.floor(Math.random() * libres.length)];
  const fecha = new Date();
  agregarFila_(shS, [fecha, g.numero, limpiar_(g.nombre, 60), g.telefono, id]);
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

  try {
    const real = claveReal_();
    if (!real) return json_({ ok: false, error: 'sin_clave' });
    if (String(d.clave || '').trim().toUpperCase() !== real.toUpperCase()) {
      Utilities.sleep(800); // frena a quien intente adivinar la clave
      return json_({ ok: false, error: 'clave' });
    }
    if (!pestana_(HOJA_BOLETOS) || !pestana_(HOJA_SORTEOS)) return json_({ ok: false, error: 'sin_hoja' });

    if (d.accion === 'lista') return json_(estado_({ ok: true }));
    if (d.accion === 'registrar') return conCandado_(function () { return registrar_(d); });
    if (d.accion === 'sortear') return conCandado_(function () { return sortear_(d); });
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
// La clave válida (texto de al menos CLAVE_MINIMO caracteres y no solo números), o '' si no hay.
function claveReal_() {
  const aj = pestana_(HOJA_AJUSTES);
  if (!aj) return '';
  const v = String(aj.getRange('B1').getDisplayValue()).trim();
  if (v.length < CLAVE_MINIMO || /^\d+$/.test(v)) return '';
  return v;
}

function claveNueva_() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para no confundir
  let c = '';
  for (let i = 0; i < 8; i++) c += letras.charAt(Math.floor(Math.random() * letras.length));
  if (!/[A-Z]/.test(c)) c = 'K' + c.slice(1); // que nunca sean solo números
  return c;
}

function limpiarId_(id) {
  return String(id || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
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

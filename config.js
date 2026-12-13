/* =========================================================
   CONFIGURACIÓN DE LA RIFA
   Cambia solo lo que está después de los dos puntos.
   Los textos van entre comillas "así" y cada línea termina en coma.
   ========================================================= */
var CONFIG = {
  // URL de tu Apps Script (la que termina en /exec).
  // Si la dejas vacía (""), la página funciona en MODO DE PRUEBA:
  // los boletos se guardan solo en ese teléfono y nada llega a la hoja.
  SCRIPT_URL: "",

  // Lo que se rifa. Aparece en los boletos y en la pantalla del sorteo.
  PREMIO: "Despensa navideña",

  // Fecha y hora del sorteo, tal como quieres que se lean.
  FECHA_TEXTO: "Viernes 18 de diciembre",  // para mensajes de WhatsApp
  FECHA_CORTA: "Vie 18 dic",               // para el boleto (corto)
  HORA: "18:30",

  // Precio de cada boleto en pesos. Si pones 0 no se muestra lo recaudado.
  PRECIO_BOLETO: 0,

  // Cuántos boletos hay a la venta. Si pones 0 no hay límite
  // (y no se muestra la barra de avance).
  BOLETOS_TOTALES: 0,

  // Con cuántos dígitos se escribe el número: 3 → 001, 002…
  DIGITOS: 3,

  // Letras que salen antes del número en el código del boleto (PG-001).
  PREFIJO: "PG",

  // Lada del país para abrir WhatsApp con el número del comprador (México = 52).
  LADA: "52"
};

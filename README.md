# Gran rifa · Juntos es Navidad

Página para **registrar los boletos que vendemos** y **hacer el sorteo en pantalla**.
Todo queda guardado en una hoja de Google.

- **Vender:** escribes nombre y teléfono de quien compra. El número se asigna solo, o puedes escribirlo si el boleto ya trae número. Se genera un boleto digital para mandárselo por WhatsApp.
- **Boletos:** lista de todos los boletos vendidos, con buscador.
- **Sorteo:** pantalla para el proyector. Los boletos giran en un carrusel, frenan en el ganador y su boleto se hace grande. El ganador lo elige la hoja de Google al azar y queda registrado. Un boleto que ya ganó no vuelve a participar.

La página pide una **clave de acceso**, porque contiene nombres y teléfonos. En la lista y en los boletos los teléfonos se ven incompletos (solo los últimos 4 dígitos), y en la pantalla del sorteo no aparecen. Aun así, **quien tiene la clave puede descargar la lista completa con los teléfonos** (los usa el botón de WhatsApp). Compártela solo con el equipo de venta y cámbiala si se filtra (ver abajo).

---

## ¿Qué hay en esta carpeta?

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La página de la rifa (registro y sorteo). |
| `config.js` | **El único archivo que necesitas editar:** URL del Apps Script, premio, fecha, precio, etc. |
| `apps-script/Codigo.gs` | El código que va dentro de la hoja de Google. |
| `img/porgracia.png` | El logo. |
| `despensa/` | La ruleta de la despensa (la campaña anterior). Sigue funcionando en `/despensa/`. |

---

## Primera vez: conectar la hoja de Google

Haz esto **una sola vez**, desde la computadora.

### 1. Crea una hoja nueva
1. Entra a <https://sheets.new> con la cuenta de Google de la iglesia.
2. Ponle nombre, por ejemplo **Rifa Juntos es Navidad**.

> Usa una hoja **nueva**. No uses la de la despensa: esa sigue conectada a la ruleta.

### 2. Pega el código
1. En la hoja: menú **Extensiones → Apps Script**. Se abre otra pestaña.
2. Borra todo lo que aparezca en el editor.
3. Abre el archivo `apps-script/Codigo.gs` de este proyecto, copia **todo** su contenido y pégalo en el editor.
4. Guarda con el ícono de disco 💾 (o `Cmd + S`).

### 3. Ejecuta "configurar"
1. En la barra de arriba del editor hay una lista de funciones: elige **configurar**.
2. Dale **▶ Ejecutar**.
3. Google pedirá permiso: **Revisar permisos** → elige tu cuenta → si dice "Google no ha verificado esta app", da clic en **Configuración avanzada → Ir a … (no seguro)** → **Permitir**. Es normal: el código es tuyo.
4. Abajo aparecerá: *"¡Listo! Tu clave de acceso es: XXXXXXXX"*.

En tu hoja ya aparecen tres pestañas nuevas:
- **Boletos**: número, nombre, teléfono y fecha de cada boleto vendido.
- **Sorteos**: cada ganador, con fecha y hora.
- **Ajustes**: en la celda **B1** está la **clave de acceso**. Puedes cambiarla por otra que quieras, con **al menos 8 letras y números** (no fechas ni solo números, para que nadie la adivine). No importan mayúsculas o minúsculas.

> No renombres las pestañas **Boletos** ni **Sorteos**: la página las busca por nombre. Las columnas **ID (no editar)** sirven para que un boleto o un sorteo no se repitan si se va la señal.

### 4. Publica el script como aplicación web
1. En el editor de Apps Script: botón azul **Implementar → Nueva implementación**.
2. En el engrane ⚙️ junto a "Seleccionar tipo", elige **Aplicación web**.
3. Llena así:
   - **Descripción:** Rifa (o lo que quieras)
   - **Ejecutar como:** **Yo**
   - **Quién tiene acceso:** **Cualquier persona**
4. **Implementar**. Copia la **URL de la aplicación web** (termina en `/exec`).

> "Cualquier persona" es necesario para que la página pueda hablar con la hoja. Aun así, nadie puede ver ni registrar boletos sin la clave.

### 5. Pega la URL en `config.js`
Abre `config.js` y pega la URL entre las comillas:

```js
SCRIPT_URL: "https://script.google.com/macros/s/AKfy...../exec",
```

Revisa también el resto de `config.js`: premio, fecha, hora, precio del boleto (`PRECIO_BOLETO`) y cuántos boletos hay a la venta (`BOLETOS_TOTALES`). Cada línea tiene una explicación.

Guarda, haz commit y push (ver abajo). En un par de minutos Netlify publica la página actualizada.

### 6. Entra a la página
La primera vez pedirá la clave (la de la pestaña **Ajustes**). Se queda guardada en ese teléfono o computadora. Para borrarla, usa **"Cerrar sesión en este dispositivo"** al final de la página.

---

## Modo de prueba
Si `SCRIPT_URL` está vacío (`""`), la página funciona **en modo de prueba**:
- Trae 16 boletos de ejemplo.
- Lo que registres se guarda solo en ese navegador; nada llega a la hoja.
- Al final de la página está el botón **"Borrar datos de prueba"**.

---

## El día del sorteo
1. Conecta la computadora al proyector y abre la página.
2. Pestaña **Sorteo → Abrir pantalla del sorteo**.
3. Usa **Pantalla completa** y deja **Sonido** activado si hay bocinas.
4. Presiona **¡Sortear!**. Si hay más premios, usa **Sortear otro premio**: el que ya ganó no vuelve a participar.

**Para ensayar antes:** activa **Modo ensayo** en esa misma pantalla. Gira igual, pero **no guarda** al ganador. Cada vez que abres la pantalla del sorteo, el modo ensayo empieza apagado.

---

## Cosas que pueden pasar

| Situación | Qué hace la página |
| --- | --- |
| Sin internet o señal mala | Avisa que no se pudo. Si vuelves a presionar "Registrar", **no se duplica** el boleto (aunque hayas corregido algo en el formulario). |
| No se puede compartir la imagen (por ejemplo, desde el navegador de WhatsApp) | Se abre la imagen del boleto: mantenla presionada para guardarla o tómale captura. |
| Dos personas vendiendo a la vez | La hoja atiende un registro a la vez, así que nunca se repite un número. |
| Escriben un número que ya existe | Avisa: "El boleto 007 ya es de Ana López". |
| Se acaban los boletos (`BOLETOS_TOTALES`) | Avisa que ya no quedan números libres. |
| Clave equivocada o cambiada | Vuelve a pedir la clave. |
| La clave se filtró | Escribe una nueva en **Ajustes → B1**. A todos se les pedirá otra vez. |
| Se va la señal justo al presionar ¡Sortear! | Avisa del error. Vuelve a presionar ¡Sortear!: si la hoja ya había elegido, sale **el mismo ganador** (no se elige a otro). |
| Me equivoqué al registrar | Corrígelo o borra la fila directamente en la pestaña **Boletos** de la hoja. La página lo verá al actualizar (↻). |
| Hice un sorteo por error | Borra esa fila en la pestaña **Sorteos**. Ese boleto vuelve a participar. |

---

## Cómo hacer cambios después

### Cambiar textos, premio, fecha, precio…
1. Edita `config.js`.
2. Sube el cambio (en GitHub Desktop: escribe un mensaje → **Commit to main** → **Push origin**; o desde la terminal: `git add . && git commit -m "Cambio de premio" && git push`).
3. Netlify publica solo en 1–2 minutos.

### Cambiar el código de Apps Script (`Codigo.gs`)
⚠️ **Importante:** si cambias el código en el editor de Apps Script, la página **no ve el cambio** hasta que publiques una versión nueva:

1. Pega el código nuevo y guarda 💾.
2. **Implementar → Gestionar implementaciones**.
3. Clic en el lápiz ✏️ de tu implementación.
4. En **Versión**, elige **Nueva versión** → **Implementar**.

Así **la URL `/exec` sigue siendo la misma** y no tienes que tocar `config.js`.
(Si en vez de esto haces "Nueva implementación", te dará una URL distinta y tendrás que pegarla otra vez en `config.js`.)

---

## Publicar en Netlify (una sola vez)
1. Entra a <https://app.netlify.com> con tu cuenta de GitHub.
2. **Add new site → Import an existing project → GitHub** → elige el repositorio **rifas**.
3. En la configuración:
   - **Branch to deploy:** `main`
   - **Build command:** *(déjalo vacío)*
   - **Publish directory:** *(déjalo vacío o pon `.`)*
4. **Deploy**. Netlify te da una dirección tipo `https://algo.netlify.app`. Puedes cambiarle el nombre en **Site configuration → Change site name**.

Desde entonces, **cada push a `main` se publica solo**.

---

## Probar en tu computadora
Desde esta carpeta, en la terminal:

```bash
python3 -m http.server 8765
```

y abre <http://localhost:8765>.

<p align="center">
  <img width="430" alt="Página principal de Ask Brave Chat Exporter" src="https://github.com/user-attachments/assets/e097cac0-8ac3-4c69-a400-dfc0c8f94bec" />
</p>

<h1 align="center">Ask Brave Chat Exporter</h1>

<p align="center">Userscript de navegador que exporta conversaciones de Ask Brave a Markdown, HTML independiente e impresión a PDF, con Fuentes citadas y resultados de compras capturados.<br />(((Creado con herramientas de IA)))</p>

<p align="center"><a href="https://github.com/user-attachments/assets/82a15cfe-143a-4831-b41d-70eed53e0b09">Ver la demostración</a></p>

## Capturas de pantalla

<div align="center">
  <img src="https://github.com/user-attachments/assets/1d8fc990-4253-402a-8087-95cad625f5cf" width="49%" />
  &nbsp;
  <img src="https://github.com/user-attachments/assets/abda0ce0-c005-4b38-a45e-7dd7e430c38c" width="49%" />
</div>

&nbsp;

<div align="center">
  <img src="https://github.com/user-attachments/assets/58aed5ab-4e66-4f27-98c6-f3434f045e18" width="49%" />
  &nbsp;
  <img src="https://github.com/user-attachments/assets/74c9fd5d-62ab-4a09-9aeb-1b23282e6343" width="49%" />
</div>

&nbsp;

<div align="center">
  <img src="https://github.com/user-attachments/assets/a9b9ebb3-175f-4dcf-9ea1-78902aee3ce4" width="49%" />
  &nbsp;
  <img src="https://github.com/user-attachments/assets/4d3e0677-56bd-437b-95ea-7b5e9c7ef0e5" width="49%" />
</div>

&nbsp;

<div align="center">
  <img src="https://github.com/user-attachments/assets/e4a13af4-dbc5-4ca8-90f1-646ff86f750b" width="50%" />
</div>

## Características

### Funciones principales

- **Exportación multiformato** — selecciona Markdown (`.md`), HTML (`.html`), PDF, o combínalos en una sola acción de exportación.
- **Descargas secuenciales** — opcionales y desactivadas en el primer uso; la elección se recuerda por separado en Brave Search estándar y Safe Search. La secuenciación automática requiere el modo de descarga **Browser API**: selecciónalo en Tampermonkey o activa **Settings | Backup → Use browser download API** y el permiso de descargas en Violentmonkey para Chromium. Violentmonkey en Firefox utiliza una ruta de descarga en la pestaña y siempre conserva el paso manual **Continue to next file**. Los demás modos no compatibles utilizan la misma alternativa segura. En las exportaciones con PDF, los modos compatibles esperan a que terminen las descargas auxiliares antes de imprimir.
- **Dos perfiles de PDF** — **Reading** mantiene tipografía a escala de pantalla, superficies claras de lector, Fuentes citadas disponibles y resultados de compras capturados. **Print-friendly** usa tipografía más pequeña a escala de impresión y oculta las Fuentes y las tarjetas de compras. Ambos abren una vista previa de impresión del navegador en sandbox para **Save as PDF**.
- **Tres métodos de captura** — **Auto**, **API only** o **Clipboard only**.
- **Títulos de conversación personalizados.**
- **Fuentes por respuesta** — las URL citadas aparecen después de cada respuesta en Markdown y HTML.
- **Controles de tamaño de fuente** — **Base**, **Questions**, **Answers**, **Headings** y **Code** (código en línea/en bloque juntos); la configuración persiste. **Code** usa `0.78rem` por defecto (12.48px con la base de 16px).
- **Resultados de compras** — los productos coincidentes capturados pasivamente aparecen con su respuesta en Markdown, HTML y PDF Reading. Los precios son reportados por Brave y pueden estar en caché.
- **Continuidad Search-to-Ask** — el botón Export está disponible en Brave Search estándar y Safe Search y permanece disponible cuando una consulta de seguimiento desde la página de resultados abre Ask sin recargar.
- **Opciones de impresión HTML** — la configuración guardada de Fuentes y compras afecta solo a Ctrl+P desde el HTML descargado; no modifica los perfiles de PDF directos.

### Salida Markdown

- Avisos de pregunta como `> [!question] Q1` (con estilo en Obsidian, cita en bloque simple en otros visores).
- Reglas horizontales entre pares de pregunta y respuesta.
- Encabezado de metadatos con título, fecha de exportación, método de captura y URL completa del Chat, incluida la consulta y el fragmento.
- Resultados de compras en una tabla de tres columnas, separada de las Fuentes formales. Solo los títulos de los productos están enlazados; los precios y los dominios de los comerciantes son texto plano.
- Una sección de Fuentes después de cada respuesta con enlaces citados.

### Salida HTML

- **Control de tema Claro/Oscuro.** La primera visita y la preferencia heredada `auto` siguen al sistema operativo; las selecciones explícitas persisten. La impresión utiliza tokens claros.
- **Paleta de código Nord** — Nord5 `#E5E9F0` en modo claro y Nord0 `#2E3440` en modo oscuro para código en línea y en bloque; los colores de sintaxis están ajustados para el contraste. La página mantiene su paleta Slate/Indigo.
- **Resaltado listo para offline** — Highlight.js tokeniza los lenguajes soportados en el momento de la exportación; el HTML/CSS resaltado viaja con la exportación y los lenguajes desconocidos permanecen como texto plano.
- Tabla de contenidos fija con resaltado de la sección activa y desplazamiento automático.
- URL completa del Chat mostrada como enlace.
- Diseño adaptable a móviles con menú hamburguesa.
- Botones de copiado para bloques de código y preguntas (al pasar el cursor); el menú de tres puntos de la tabla (al pasar el cursor) ofrece **Copy for Excel (TSV)**, **Copy as Text** o **Copy Markdown**.
- El HTML descargado tiene su propia hoja de estilos Ctrl+P: solicita márgenes de 0.5in, añade una página de Contenidos cliqueable con estilo, oculta la interfaz de pantalla y los metadatos de exportación, imprime un título nítido, repite los encabezados de tabla y usa la escala de impresión 0.78 para el cuerpo / 0.92 para el código. Los perfiles de PDF directos usan una vista previa separada en sandbox.
- Las tarjetas de compras aparecen en una cuadrícula de tres columnas con deduplicación de URL y etiquetas claras reportadas por Brave para ofertas alternativas.
- Los bloques de Fuentes incluyen favicons y enlaces cliqueables.

### Compatibilidad y pruebas

- **Pruebas de Search-to-Ask:** antes del incremento de metadatos de la v1.5.10, probé los dominios Brave Search estándar y Safe Search, incluidos Ask directo, Atrás/Adelante, una conversación antigua de la barra lateral y Nueva conversación. Las respuestas y las Fuentes coincidieron cuando estaban disponibles, sin botón duplicado.
- **Regresiones automatizadas:** la suite sin conexión cubre la preferencia secuencial desactivada en el primer uso, la persistencia independiente en ambos hosts, el orden de descarga predeterminado, la condición explícita Continue, la matriz de capacidades de `GM_download`, la limpieza de Blob URL, la clasificación de cancelaciones, los resultados ambiguos de Tampermonkey/Chromium, los fallos detallados y la conexión de la alternativa. Usa estado sintético y no prueba el Save As nativo ni un gestor de userscripts instalado.
- **Matriz manual de v1.5.13 reportada:** Chrome 159.0.8154.113 con Tampermonkey 5.5.1 y Violentmonkey 2.50.0, y Firefox 150.0.3 con Tampermonkey 5.5.1 y Violentmonkey Beta 2.50.8. El modo Browser API usa finalización automática solo en combinaciones compatibles; el modo Native y Violentmonkey en Firefox conservan el paso manual Continue. Estos resultados corresponden a las configuraciones indicadas, no certifican todas las versiones.
- **Cobertura offline existente:** pasan 11/11 comprobaciones de texto de pregunta/Markdown, 15/15 de respuesta/Fuentes y 6/6 de compras/diagnóstico. Pasan las comprobaciones de metadatos de etiqueta de copiado/versión, sintaxis JavaScript y el ciclo de vida simulado del timeout de la vista previa de PDF.
- **Comprobaciones de diseño PDF:** las pruebas de paginación de tablas de Reading y de relleno de Contents pasan en Firefox 153.5.0 ESR headless con ajustes A4/0.5in/background-on. Las pruebas cubren encabezados repetidos y continuación de tablas largas, así como el recuadro de Contents exclusivo de Reading. Las comprobaciones headless/offline no certifican todos los diálogos de impresión nativos ni todas las combinaciones de navegador/gestor de userscripts. La comprobación nativa del PDF Reading pasó en Firefox 150.0.3/Tampermonkey 5.5.0; esta es una configuración reportada, no una matriz exhaustiva.
- **Manejo del portapapeles en Firefox** — observa las llamadas clipboard-write de la página en lugar de intentar leer el portapapeles sin un gesto del usuario.
- **Detección localizada del botón de copiado** — reconoce las etiquetas de Brave proporcionadas para 49 entradas de idioma de visualización (38 etiquetas de respaldo distintas, incluidos alias heredados).

### Gestores de userscripts

| Gestor | Estado | Notas |
|---|---|---|
| **Tampermonkey** | Objetivo previsto | No todas las combinaciones de navegador/gestor/versión están certificadas de forma independiente. |
| **Violentmonkey** | Objetivo previsto | No todas las combinaciones de navegador/gestor/versión están certificadas de forma independiente. |
| **Greasemonkey** | No compatible | Sin promesa de compatibilidad. |

---

## Instalación

### Requisitos

Instala **Tampermonkey** (recomendado) o **Violentmonkey**:

- [Chrome Web Store — Tampermonkey](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
- [Firefox Add-ons — Tampermonkey](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
- [Firefox Add-ons — Violentmonkey](https://addons.mozilla.org/en-US/firefox/addon/violentmonkey/)
- [Microsoft Edge Add-ons — Tampermonkey](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)

### Instalar el script

1. **Greasy Fork:** abre la [página de Ask Brave Chat Exporter](https://greasyfork.org/en/scripts/561042-ask-brave-chat-exporter) y selecciona **Install this script**.
2. **GitHub:** abre o descarga el [script estable](https://raw.githubusercontent.com/abdo2048/Ask-Brave-Chat-Exporter/main/Ask-Brave-Chat-Exporter.js). Si el enlace `.js` no muestra un aviso de instalación, usa la opción **Install from URL** de tu gestor o importa/pega el script, luego revisa y confirma.

## Uso

1. Abre una conversación de Ask directamente en [search.brave.com/ask](https://search.brave.com/ask) o [safe.search.brave.com/ask](https://safe.search.brave.com/ask), o empieza en cualquiera de las páginas de Brave Search y usa una consulta de seguimiento desde un resultado de búsqueda para entrar en Ask.
2. Haz clic en el botón **💾 Export** en la esquina inferior derecha. Puede aparecer en la página de búsqueda y permanece disponible durante la transición; no se necesita recargar.
3. Elige formatos, perfil de PDF si es necesario, método de captura, título, fuentes y opciones de impresión.
4. Haz clic en **Export selected formats**. Si se selecciona PDF, usa **Save as PDF** en el diálogo de impresión del navegador. Con PDF y otros formatos, los modos compatibles terminan las descargas auxiliares antes de imprimir. **Sequential downloads** controla si los archivos se descargan en paralelo (desactivado) o uno por uno (activado). La secuenciación automática requiere Browser API; Violentmonkey en Firefox y cualquier gestor en modo Native utilizan el paso manual **Continue to next file**.

## 🛑 Notas

Si el navegador solicita acceso al portapapeles, elige **Allow** cuando quieras exportar. El script usa los controles Copy de Brave para capturar el texto que se muestra actualmente; rechazarlo puede impedir la captura basada en portapapeles.

![Aviso de permiso de portapapeles de Brave](https://github.com/user-attachments/assets/163137af-ddb7-4545-bd02-10db670be13c)

---

## Opciones de exportación explicadas

| Opción | Qué hace |
|---|---|
| **Formats** | Selecciona Markdown, HTML, PDF o cualquier combinación. Markdown y HTML se descargan como archivos; PDF abre la vista previa de impresión del navegador. |
| **Sequential downloads** | Desactivado en el primer uso; tu elección se recuerda por separado en cada host de Brave Search. La secuenciación automática requiere Browser API. En Violentmonkey activa **Settings | Backup → Use browser download API** y concede el permiso de descargas; en Firefox se mantiene el paso manual. Sin PDF, activado serializa los archivos. Con PDF, los modos compatibles esperan a que terminen las descargas auxiliares: desactivado las inicia en paralelo; activado, una por una. Si no hay callbacks fiables, primero se imprime el PDF y después se inician las descargas normales. |
| **PDF profile** | Elige **Reading** o **Print-friendly** para el PDF generado por el exportador. Las opciones de impresión HTML no afectan a estos perfiles. |
| **Capture method** | Elige **Auto**, **API only** o **Clipboard only**. Comprobar las respuestas puede cambiar el contenido del portapapeles y tardar más en chats largos. |
| **Include Sources when printing HTML** | Se aplica solo a Ctrl+P desde el HTML descargado; no cambia la vista en pantalla ni los perfiles de PDF directos. |
| **Include shopping results when printing HTML** | También se aplica solo a Ctrl+P desde el HTML descargado. Los resultados capturados aparecen solo cuando Brave proporcionó datos coincidentes. |
| **Font size** | Cinco controles deslizantes guardados: **Base**, **Questions**, **Answers**, **Headings** y **Code** (código en línea y en bloque juntos; por defecto `0.78rem` / 12.48px con la base de 16px). |

### Métodos de captura de un vistazo

| Modo | Texto de la respuesta | Fuentes |
|---|---|---|
| **Auto** | Mantiene la respuesta que se muestra actualmente; el texto capturado de la API se usa solo para una coincidencia verificada. | Añade Fuentes capturadas solo cuando la coincidencia es clara; de lo contrario, mantiene la respuesta visible sin Fuentes inciertas. |
| **API only** | Requiere que cada respuesta visible se verifique con los datos capturados de la API. | Se detiene si alguna respuesta visible no se puede verificar. |
| **Clipboard only** | Usa el texto copiado por los controles Copy de Brave. | Aún puede incluir Fuentes capturadas cuando la coincidencia de la respuesta está verificada. |

---

## Impresión y PDF: elige una ruta

| Ruta | Úsala cuando… | Pasos | Configuraciones que se aplican |
|---|---|---|---|
| **PDF generado por el exportador** | Quieres uno de los dos diseños del exportador. | Selecciona **PDF**, elige **Reading** o **Print-friendly** y luego elige **Save as PDF** en la vista previa del navegador. | Se aplica el perfil de PDF seleccionado. Las casillas de impresión HTML no se aplican. |
| **Imprimir HTML descargado** | Ya tienes una exportación `.html` y quieres imprimirla o usar sus controles exclusivos de HTML. | Abre el archivo `.html` y pulsa **Ctrl+P** (o **Cmd+P** en macOS). | Los ajustes guardados **Include Sources** e **Include shopping results** se aplican solo a esta ruta; no cambian la vista en pantalla. |

### Comparación de perfiles PDF

| Perfil | Ideal para | Fuentes y compras | Estilo de página |
|---|---|---|---|
| **Reading** | Lectura en pantalla | Mantiene las Fuentes citadas disponibles y los resultados de compras capturados. | Tipografía a escala de pantalla, superficies claras estilo lector y la pila de fuentes HTML cuando está disponible. |
| **Print-friendly** | Impresión en papel | Oculta las Fuentes citadas y los resultados de compras. | Tipografía más pequeña a escala de impresión, fuentes del sistema y rellenos blancos. |

Ambos perfiles abren la vista previa de impresión del navegador en sandbox. El PDF está paginado —no es una captura de pantalla del HTML— con una página de Contenidos impresa en lugar de la barra lateral. El HTML descargado tiene su propia hoja de estilos de impresión integrada y solicita márgenes de 0.5in; el diálogo de impresión del navegador puede anularlos.

### Consejos de impresión

- Para solicitar fondos de color de acento CSS, activa **Background graphics** en el diálogo del navegador cuando esté disponible. La configuración del navegador puede anular los colores CSS; **Print-friendly** usa rellenos blancos intencionalmente.
- La disponibilidad y las métricas de las fuentes varían según el navegador, por lo que el ajuste de línea puede cambiar. **Reading** usa la pila de fuentes HTML cuando está disponible; el PDF **Print-friendly** y el HTML descargado usan fuentes del sistema para reducir problemas de mapeo de texto en PDF.
- La selección y apariencia del texto en PDF puede variar según el navegador y la configuración de impresión. Si tu editor de PDF no puede seleccionar texto, prueba abrir el archivo en Firefox o Adobe Reader.

---

## ¿Cómo funciona?

Para permanecer activo cuando Brave navega desde los resultados de búsqueda a Ask dentro del mismo documento, el userscript coincide con ambos hosts de Brave Search. Por lo tanto, el botón Export también es visible en las páginas de búsqueda.

### Captura pasiva y verificación

Ask Brave obtiene los datos de la conversación desde `/api/tap/v1/stream` como JSON delimitado por saltos de línea. El script envuelve `window.fetch` al inicio del documento y observa las respuestas relevantes de `fetch` y `XMLHttpRequest` sin alterar las respuestas que usa la página. Los turnos capturados y las URL de citas permanecen en la memoria de la página.

En el momento de la exportación, el script lee las preguntas de la página visible y usa los controles Copy de Brave para obtener las respuestas que se muestran actualmente. Conserva los saltos de línea, tabulaciones y sangría originales de las preguntas; los controles de expandir/contraer de Brave se eliminan estructuralmente de un clon para que no se eliminen palabras escritas por el usuario. El texto normalizado de las preguntas se usa solo para identidad y coincidencia. El texto capturado de las respuestas y las Fuentes se usan solo cuando la respuesta visible coincide claramente con el turno capturado correspondiente. Las citas ambiguas fallan de forma cerrada. **Auto** mantiene el texto visible no coincidente sin Fuentes no verificadas; **API only** se detiene si alguna respuesta visible no se puede verificar; **Clipboard only** usa el texto copiado de la respuesta, mientras que las Fuentes aún pueden incluirse cuando su coincidencia es clara.

### Resultados de compras

El script observa pasivamente los resultados de compras coincidentes devueltos por Brave y asocia los productos elegibles con sus posiciones de respuesta. Los resultados se renderizan por separado de las Fuentes formales en Markdown, HTML y PDF Reading. El diseño de tres columnas no es un límite de tres productos. El exportador aplica sus exclusiones de URL y ofertas anidadas, no visita ni scrapea páginas de minoristas y no verifica precios; los precios son reportados por Brave y pueden estar en caché.

### Vista previa de PDF

El exportador valida el documento de vista previa en sandbox antes de esperar las fuentes y ceder el control al flujo de impresión del navegador. **Reading** añade un recuadro discreto en la página de Contenidos impresa y mantiene juntos los grupos elegibles y compactos de encabezado/tabla cuando caben; las tablas largas siguen siendo fragmentables con encabezados repetidos. Las reglas de impresión de **Print-friendly** y del HTML descargado permanecen separadas.

**Detalles técnicos completos:** consulta [TECHNICAL.md](TECHNICAL.md).

---

## Limitaciones conocidas

- **Solo la conversación actual.** El script exporta la conversación que está abierta actualmente en el navegador.
- **Greasemonkey no es compatible.** Tampermonkey y Violentmonkey son los objetivos previstos; las combinaciones de navegador/gestor/versión varían.
- **Variación de impresión del navegador.** El renderizado de PDF, la selección de texto y los colores de fondo pueden variar según el navegador y la configuración del diálogo de impresión; el navegador puede anular las solicitudes de color CSS.
- **Interfaz localizada.** El respaldo del botón de copiado cubre las 49 entradas de idioma de visualización de la lista proporcionada por Brave. Si falta una etiqueta nueva, abre un issue con el texto exacto del botón.
- **El HTML independiente no está sanitizado.** Trata el HTML exportado como no confiable si el contenido de la conversación no es confiable. La CSP de la vista previa de PDF en sandbox no protege el HTML descargado.
- **El modo Deep Research** exporta la respuesta final y las Fuentes, pero no la línea de tiempo especializada de la interfaz.

---

## Registro de cambios

Consulta [CHANGELOG.md](CHANGELOG.md) para ver el historial de versiones públicas:

- **v1.5.13** — finalización de descargas coordinada por el gestor, descargas auxiliares en paralelo o secuenciales para exportaciones PDF, puente de captura/portapapeles en el contexto de página de Firefox, controles de descarga más claros y vista previa PDF aislada con cierre/reintento automático.
- **v1.5.12** — recuerda la elección opcional de **Sequential downloads** por separado en cada host de Brave Search, a la vez que mantiene la condición explícita Continue y el flujo de publicación `@grant none`.
- **v1.5.11** — conserva el texto multilínea original de las preguntas; mejora el ciclo de vida de espera de la vista previa de PDF y el diseño de Reading, a la vez que mantiene la fragmentación de tablas largas y los encabezados repetidos.
- **v1.5.10** — continuidad Search-to-Ask entre Brave Search estándar y Safe Search, con un incremento de versión para que los gestores puedan ofrecer la actualización.
- **v1.5.9** — coincidencia respuesta visible/Fuentes, exportación combinada y perfiles de PDF, Safe Search, etiquetas Copy localizadas, resultados de compras y espaciado Markdown.
- **v1.5.2** — Fuentes por respuesta, controles de método de captura y fuentes, y mejoras de impresión.
- **v1.2 (2025-12)** — exportación inicial a Markdown y HTML.

---

## Hoja de ruta

Leyenda de estado: ✅ **Hecho** · 🚧 **En curso** · 📋 **Planeado** · ⏸️ **Aplazado** · ❌ **No viable según el alcance original**

### Fase 1 — Exportación principal ✅ *(publicada en la v1.2)*

- Exportación Markdown + HTML mediante los controles Copy de Brave.
- Títulos de conversación personalizados.
- Tema HTML con estilo, modo oscuro y diseño adaptable.

### Fase 2

- ✅ **Exportación PDF** — publicada en la v1.5.2 y refinada en la v1.5.11. Los diseños de impresión ocultan la barra lateral/interactividad, repiten los encabezados de tabla y mantienen juntos los grupos elegibles y compactos de encabezado/tabla cuando caben.
- ✅ **URL del Chat en las exportaciones** — incluida en la v1.5.9; conserva la URL completa actual, incluidos los parámetros de consulta y el fragmento.
- 📋 **Metadatos HTML editables** — planeado; permitir editar el título y la URL del Chat directamente en el HTML exportado.

### Fase 3

- ✅ **Sección de Fuentes** — publicada en la v1.5.2; cada respuesta incluye una lista numerada de Fuentes en Markdown y HTML.
- ✅ **Resultados de compras de Brave** — incluidos en la v1.5.9. Las tarjetas de resultados estáticas permanecen en las posiciones de respuesta en Markdown, HTML y PDF Reading. Los precios pueden estar en caché; los minoristas no se scrapean ni se abren.
- ✅ **Opciones de exportación configurables** — parcialmente publicadas. Las opciones actuales incluyen tres métodos de captura, controles deslizantes de tamaño de fuente y ajustes de impresión HTML. Pendiente: longitud del título, plantillas de nombres de archivo y un panel de opciones consolidado.
- 📋 **Exportación masiva por sesión** — planeado: exportar conversaciones cuyo estado se capturó durante la sesión actual.
- 📋 **Exportación masiva de toda la barra lateral** — planeado; requiere ingeniería inversa de la fuente de datos de la barra lateral y la cadena de firma.
- ⏸️ **Conversor Markdown a HTML** — aplazado como utilidad separada; solo podría incluir información presente en el Markdown proporcionado.

## Dependencias

- **Marked.js 15.0.12** — conversión de Markdown a HTML.
- **Highlight.js 11.11.1** — resaltado de sintaxis.
- **Inter** y **JetBrains Mono** — tipografía de la página exportada cuando está disponible.

## Contribuir

Los informes de errores, pull requests y sugerencias son bienvenidos. Al reportar un error, incluye las versiones del navegador y del gestor de userscripts cuando se conozcan, y un error conciso con datos sensibles ocultos si es relevante. Comparte una URL de Ask solo cuando la conversación sea segura de divulgar; de lo contrario, omítela. **No** publiques prompts/respuestas privadas, `window.__ABX`, tokens, cookies, encabezados de solicitud, datos de sesión ni URL de conversaciones privadas.

Consulta [TECHNICAL.md](TECHNICAL.md) para ver notas de arquitectura y privacidad antes de proponer cambios de código.

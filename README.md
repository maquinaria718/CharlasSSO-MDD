# Charlas SSO - MDD

![Charlas SSO y Momentos de Diálogo](portada.png)

**Link para el grupo:** https://maquinaria718.github.io/CharlasSSO-MDD/

Página para llevar la **Charla SSO de 5 minutos** y los **Momentos de Diálogo (MDD)**: a quién le toca cada día (grupo de día y grupo de noche), la hoja de la charla, la foto con los datos para WhatsApp, compromisos con seguimiento, pregunta al azar y reto semanal. Se instala en el teléfono como app con el ícono **CHARLAS-MDD**.

## Instalar en el teléfono

- **Android (Chrome):** abre el link → aparece **Instalar CHARLAS-MDD** (o menú ⋮ → **Instalar app**).
- **iPhone (Safari):** abre el link → botón Compartir ⬆️ → **Agregar a inicio**.

Queda con su ícono, se abre a pantalla completa como cualquier app y funciona aunque no haya señal. Cuando se sube algo nuevo a GitHub, la app se actualiza sola.

## Documentos que la página lee sola

Todo va dentro de la carpeta `documentos/`:

| Carpeta | Qué poner |
|---|---|
| `documentos/charlas/` | Los catálogos en PDF, con el número de charlas en el nombre: `Catalogo 31 charlas SSO.pdf`, `Catalogo 54 charlas SSO.pdf`. Se usa uno por vuelta. |
| `documentos/mdd/` | PDF del temario de MDD del periodo (Zafra o Reparación). |
| `documentos/turnos/` | Excel de turnos (una hoja por área, semanas con Día / Noche / Descanso). |
| `documentos/calendario/` | Calendario de reuniones de MDD (imágenes, PDF o Excel). |

Para cambiar un documento: súbelo a su carpeta o reemplázalo con el mismo nombre. La próxima vez que alguien abra la página se lee solo (o en **Ajustes → Revisar ahora**). No hay que tocar `index.html`.

**Límite de GitHub:** desde la página web solo se suben archivos de **menos de 25 MB**. Si un PDF pesa más, comprímelo antes (por ejemplo en ilovepdf.com → Comprimir PDF).

## Actualizar

- **Documentos:** entra a la carpeta en GitHub → **Agregar archivo → Subir archivos** → arrastra el archivo → **Confirmar cambios**.
- **La página:** sube el `index.html` nuevo encima del anterior. El link no cambia.

## Que todos vean lo mismo (una sola vez)

1. En Google Sheets crea una hoja nueva → **Extensiones → Apps Script**. Borra lo que trae, pega `Codigo.gs` y guarda.
2. Arriba elige la función **instalar** y toca **Ejecutar** (acepta los permisos).
3. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**. Copia la URL que termina en `/exec`.
4. En GitHub abre `config.json`, toca el lápiz ✏️, pega la URL entre las comillas de `"script": ""` y toca **Confirmar cambios**.

Desde ahí todos los teléfonos usan los mismos datos: lo que uno registra, los demás lo ven en menos de un minuto. Además cada charla, foto, ausencia, compromiso y punto cae en Google Sheets (para Power BI) y las fotos en Drive.

## Notas
- `documentos/lista.json` es solo un respaldo por si GitHub limita las consultas; no hace falta editarlo.

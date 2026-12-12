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

## Notas

- Los registros (charlas dadas, fotos, compromisos, puntos) se guardan en cada teléfono. Para tenerlos juntos, conecta el script de Google Sheets en **Ajustes**: todo cae a la hoja y las fotos a Drive.
- `documentos/lista.json` es solo un respaldo por si GitHub limita las consultas; no hace falta editarlo.

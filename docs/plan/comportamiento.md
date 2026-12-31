# Comportamiento esperado

Completa y aclara el `README.md`. Lo no cubierto aquí se rige por el README.

## 1. Árbol

- Refleja en tiempo real crear, cerrar, mover, activar, navegar, fijar, separar y unir pestañas, y crear, cerrar y enfocar ventanas.
- Una pestaña nueva abierta desde otra se inserta como hija de la que la abrió, si están en la misma ventana. Las demás se insertan según su orden en la ventana.
- Mover un nodo de pestaña abierta dentro del árbol mueve la pestaña real cuando cambia su orden o su ventana. El orden real es el recorrido en profundidad de las pestañas abiertas bajo el nodo de ventana.
- Una pestaña abierta que se mueve fuera de toda ventana pasa a una ventana nueva.
- Los grupos nativos se guardan como dato de la pestaña y se recrean al restaurar. El nodo "grupo" es un agrupador propio y no crea grupos nativos.
- El título visible es `customTitle` si existe. Editar una pestaña o ventana cambia `customTitle`, nunca el título original; dejarlo vacío lo elimina.

### Texto especial al terminar de editar una nota

| Texto | Resultado |
|---|---|
| Empieza con `2G ` | Grupo; el resto es su título |
| Solo `-`, cuatro o más | Separador `line` |
| Solo `=`, cuatro o más | Separador `double` |
| Solo `.`, cuatro o más | Separador `dots` |

## 2. Cerrar, guardar y borrar

**Regla principal:** el árbol es la fuente de verdad. Un nodo solo se borra con una acción de borrado en la vista de la extensión. Si una pestaña o ventana se cierra por cualquier otro medio (la X, `Ctrl/Cmd+W`, otra extensión, `window.close()`, cierre o caída del navegador), su nodo pasa a guardado y conserva lugar, título, notas e hijos.

Que el árbol sea la fuente de verdad no significa que vuelva a abrir lo que el usuario cerró: solo conserva el registro.

**Excepciones:** se eliminan sin guardar, si no tienen `customTitle` ni hijos:
- una pestaña en blanco (`about:blank` o la página de nueva pestaña);
- una ventana que quedó sin ningún nodo, por ejemplo porque sus pestañas se movieron a otra.

**Nodo protegido** (solo se usa al borrar una ventana abierta con `Supr`): tiene `customTitle`, o algún descendiente que sea nota, grupo o separador.

| Acción | Resultado |
|---|---|
| Cerrar pestaña fuera de la extensión | Pasa a guardada en el mismo lugar, con sus hijos. Los hijos abiertos siguen abiertos |
| Cerrar ventana fuera de la extensión | La ventana y todas sus pestañas pasan a guardadas |
| Mover una pestaña a otra ventana desde el navegador | No es un cierre: el nodo se mueve a la otra ventana |
| Reabrir una pestaña cerrada (`Ctrl/Cmd+Shift+T`) | Se vincula al nodo guardado más reciente cerrado fuera de la extensión con la misma URL, en vez de crear otro. T02 define cómo distinguirlo de abrir esa URL a mano |
| Abrir a mano una URL que ya está guardada | Crea un nodo nuevo; el guardado no cambia |
| Cierre completo o caída del navegador | Todo lo que estaba abierto se conserva (§4) |
| Retroceso, o comandos globales de guardar y cerrar | Todas las pestañas abiertas del nodo pasan a guardadas y luego se cierran |
| `Supr` en nodo guardado, nota, grupo o separador | Elimina el nodo y sus descendientes. Las pestañas abiertas que contenga se cierran |
| `Supr` en ventana abierta | Elimina las pestañas no protegidas, abiertas o guardadas, y cierra las abiertas. Las protegidas conservan su estado, abierta o guardada, junto con el nodo de ventana. Si no queda nada, se elimina la ventana |
| `Supr` en pestaña abierta | La cierra y elimina el nodo; sus hijos ocupan su lugar |
| `Q` | Pide confirmación con el número de ventanas y pestañas; luego guarda y cierra todas, salvo la vista |

- `openAtLastSave` se fija cuando una ventana se cierra, por cualquier medio: `true` en las pestañas abiertas en ese momento y `false` en las que ya estaban guardadas. Cerrar una sola pestaña la deja en `false`.
- La ventana de la vista no aparece en el árbol y no se cierra con los comandos de guardar.
- Si el navegador no cierra una pestaña, su nodo vuelve a `open`.
- **Deshacer** (`Ctrl/Cmd+Z`) revierte cambios del árbol, no del navegador: tras borrar una pestaña abierta, reaparece como guardada. Nunca revierte cambios hechos desde el navegador. Si el lugar original ya no existe, el nodo va al final de la raíz.

## 3. Restaurar

- Doble clic o `Espacio` en un nodo abierto lo enfoca; en una pestaña guardada, la abre; en una ventana guardada, abre todas sus pestañas guardadas.
- `Alt` + doble clic en una ventana abre solo las que tienen `openAtLastSave`. `Shift+clic` abre en una ventana nueva y `Ctrl/Cmd+clic` en la última ventana usada.
- Una pestaña guardada se abre en su ventana si está abierta. Si está guardada, se abre la ventana solo con esa pestaña. Si no tiene ventana, usa la última ventana usada.
- El nodo restaurado es el mismo: conserva ID, posición, título y notas.
- Se conservan orden, pestaña activa, fijadas, grupos nativos, estado y posición de la ventana. Si la posición queda fuera de las pantallas, se centra.
- Restaurar más de 20 pestañas pide confirmación y las abre por lotes.
- Si una URL no se puede abrir, el nodo sigue guardado y se muestra un aviso. Las demás continúan.

## 4. Reinicio del navegador

Si `storage.session` tiene `LiveMap`, es la misma sesión: solo se compara con el estado real. Si no, se reconcilia:

1. Emparejar ventanas reales con nodos de ventana `open`, por coincidencia de URLs y su orden, de mayor a menor puntaje.
2. En cada par, emparejar pestañas por URL y orden relativo; luego, las restantes por URL entre ventanas.
3. Lo real sin pareja crea nodos nuevos.
4. Los nodos `open` sin pareja quedan pendientes durante un periodo de gracia, porque la restauración del navegador puede ser gradual. Cada pestaña que aparezca intenta primero emparejarse con uno pendiente.
5. Al vencer el periodo, los pendientes pasan a `saved` con `openAtLastSave: true`. Nunca se borran.

Reconciliar dos veces seguidas no produce cambios la segunda vez. El periodo se define con los datos de T02 y debe sobrevivir a la detención del background.

## 5. Teclado y ratón

Los atajos no actúan mientras se edita texto. `Mod` es Ctrl en Windows y Linux, y Cmd en Mac.

| Acción | Windows / Linux | Mac |
|---|---|---|
| Nota como último hijo | `Ins` o `I` | `I` |
| Nota como padre | `Shift+Ins` o `Shift+I` | `Shift+I` |
| Nota como primer hijo | `Alt+Ins` o `Alt+I` | `Option+I` |
| Nota hermana después / antes | `Enter` / `Shift+Enter` | igual |
| Nota al final del árbol | `Alt+Enter` | `Option+Enter` |
| Grupo / separador | `Shift+G` / `L` | igual |
| Editar en diálogo | `F2` | `F2` |
| Guardar y cerrar | `Retroceso` | `delete` |
| Borrar | `Supr` | `fn+delete` o `Cmd+delete` |
| Restaurar o enfocar | `Espacio` | igual |
| Bajar / subir de nivel | `Tab` / `Shift+Tab` | igual |
| Mover nodo | `Ctrl+flechas` | `Option+flechas` |
| Mover al inicio / final de sus hermanos | `Ctrl+Home` / `Ctrl+End` | `Option+Home` / `Option+End` |
| Ir al inicio / final del árbol | `Home` / `End` | igual |
| Colapsar / expandir | `←` / `→`, `-` / `+` | igual |
| Aplanar / mover ventana o grupo al final | `/` / `E` | igual |
| Vista clonada / siguiente ventana abierta | `C` / `W` | igual |
| Deshacer scroll / cerrar todas | `S` / `Q` | igual |
| Cortar, copiar, pegar | `Mod+X`, `Mod+C`, `Mod+V` | igual |
| Deshacer / rehacer | `Mod+Z` / `Mod+Shift+Z` | igual |
| Imprimir / respaldar ahora | `Mod+P` / `Mod+B` | igual |
| Copiar al arrastrar | `Ctrl` o `Alt` | `Option` |

- `Esc` y luego `Tab` saca el foco del árbol, para no atrapar a quien usa solo el teclado.
- Los atajos usan la tecla escrita (`event.key`), salvo combinaciones con Option, que usan `event.code`.
- Los comandos globales no traen combinación asignada: `save-close-tab`, `save-close-window`, `save-close-all`.
- La vista clonada comparte el árbol y lo colapsado; su scroll y su cursor son propios.
- "Expandir todo" guarda qué estaba colapsado para poder deshacer la expansión.

## 6. Respaldos

Formato propio, usado en exportación, local y Drive:

```ts
interface BackupFile {
  format: 'tree-tab-manager'; version: 1;
  createdAt: number; deviceLabel: string; appVersion: string;
  tree: Tree;
}
```

- **Local:** `d-backup-<fecha ISO>.json` en IndexedDB, máximo 20. La interfaz advierte que se pierden al desinstalar la extensión y ofrece descargarlos.
- **Drive:** API v3, `spaces=appDataFolder`, máximo 30 en total. Se borra el más antiguo solo después de una subida exitosa, y nunca el único respaldo de otro equipo.
- **Automático:** cada 24 horas con `alarms`, y al iniciar si ya pasaron. Crea el local y, si hay autorización, el de Drive. El proceso automático nunca abre una ventana de autorización.
- **Indicador:** exitoso, fallido o sin intento desde el inicio del navegador. Explica la causa y ofrece reconectar.
- **Restaurar:** se arrastra la raíz o una parte desde el visor a la vista. Todo entra como guardado y con IDs nuevos; nunca reemplaza el árbol.

## 7. Formato anterior `.tree`

JSON con un arreglo de operaciones. Se importa sin ejecutar ni copiar código antiguo.

```jsonc
[
  { "type": 2000, "node": { "type": "session", "data": { "treeId": "…" } } },  // raíz
  [2001, { "type": "savedwin", "data": { } }, [0]],                           // nodo y ruta
  [2001, { "data": { "url": "…", "title": "…" } }, [0, 0]],                   // sin type = savedtab
  { "type": 11111, "time": 1700000000000 }                                     // fin
]
```

- La ruta son índices desde la raíz: `[0, 2]` es el tercer hijo del primer hijo. Los padres siempre aparecen antes.
- Los campos opcionales del nodo son `colapsed` (con esa ortografía), `marks` y los internos `dId`, `cdId`, `sdId`, `sdIdKnot`, que se ignoran.

| `type` | Se convierte en | Datos |
|---|---|---|
| `session` | Raíz del fragmento | |
| `win`, `savedwin`, `waitingwin` | `window` guardada | Posición, `closeDate`, `crashDetectedDate` |
| `tab`, `savedtab`, `waitingtab`, `attachwaitingtab`, o ausente | `tab` guardada | `url`, `title`, `favIconUrl`, `pinned`, `active` |
| `textnote` | `note` | `note` |
| `separatorline` | `separator` | `separatorIndx`: 0 `line`, 1 `double`, 2 `dots` (antes era una línea discontinua) |
| `group` | `group` | Título en `marks` |

- `openAtLastSave` es `true` para `tab` y `win`.
- Título personalizado: `marks.customTitle`, o los alias `marks.J` y `marks.W`. Los colores e iconos personalizados por nodo se ignoran.
- Un archivo sin el cierre `11111` está incompleto: importar lo legible y avisar. Un nodo desconocido se convierte en nota con su texto, sin detener la importación.
- El archivo no es de confianza: validar tipos, limitar tamaño y profundidad, y tratar títulos y URLs como texto.

## 8. Opciones y aspecto

- **Backup:** cuenta de Drive, respaldar ahora, lista con ver, descargar y borrar, etiqueta del equipo, exportar, abrir archivo.
- **General:** activar con un clic, auto-scroll a la ventana activa, abrir la vista al iniciar, mostrar "Backup Now" en la barra, idioma, atajos.
- **Colors:** tema claro, oscuro o del sistema; colores de guardados, abiertos, activo y notas, con vista previa, aviso de contraste bajo y botón para restablecer.
- **About:** versión y enlace a la tienda, visible solo si hay una URL configurada.
- El icono de la extensión abre o enfoca la vista y resalta la ventana desde la que se pulsó. Su tooltip muestra pestañas y ventanas.

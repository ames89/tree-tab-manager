# Decisiones y contratos

## 1. Decisiones de producto

**Confirmada** = la persona dueña lo pidió. **Por defecto** = propuesta que puede cambiar; aíslala para que sea fácil modificarla.

| # | Decisión | Estado |
|---|---|---|
| D1 | Chrome, Edge, Brave y Firefox. Safari queda fuera | Confirmada (Safari: por defecto) |
| D2 | Interfaz moderna con un framework visual nuevo | Confirmada |
| D3 | Uso personal, pero preparada para publicarse | Por defecto |
| D4 | Nombre "Tree Tab Manager", con identidad y OAuth propios | Por defecto |
| D5 | Importar archivos `.tree` de la versión anterior | Por defecto |
| D6 | Vista en ventana propia; el panel lateral llega en T70 | Por defecto |
| D7 | Atajos adaptados a Mac y configurables | Por defecto |
| D8 | Deshacer general y confirmación antes de cerrar todas las ventanas | Por defecto |
| D9 | Al borrar una ventana abierta, las pestañas con notas siguen abiertas | Por defecto |
| D10 | Conservar grupos nativos y pestañas fijadas al restaurar | Por defecto |
| D11 | Ignorar por completo las ventanas de incógnito | Por defecto |
| D12 | Respaldo automático local y en Drive, este último solo si está autorizado | Por defecto |
| D13 | Español e inglés | Por defecto |
| D14 | Diseño compacto; temas claro, oscuro y del sistema | Por defecto |
| D15 | El árbol es la fuente de verdad: un nodo solo se borra desde la vista de la extensión. Lo que se cierra por cualquier otro medio queda guardado en su lugar | Confirmada |
| D16 | Únicas excepciones a D15: pestañas en blanco y ventanas vacías, sin nada que conservar (ver `comportamiento.md` §2) | Por defecto |
| D17 | Cerrar varias veces la misma URL deja un nodo por cada pestaña; no se unen duplicados | Por defecto |
| D18 | Navegar dentro de una pestaña actualiza su nodo; no guarda la página anterior | Por defecto |

## 2. Stack

Versiones consultadas en npm el 2026-12-31. T01 fija las versiones exactas en `package-lock.json`.

| Área | Elección |
|---|---|
| Extensión | WXT 0.21, `srcDir: 'src'`, Manifest V3 en todos los navegadores |
| Lenguaje | TypeScript estricto. Se prefiere 7.x; si WXT, ESLint u otra herramienta no lo soporta, usar la última versión compatible |
| UI | React 19, shadcn/ui sobre Base UI, Tailwind CSS 4 |
| Árbol | Componente propio + `@tanstack/react-virtual` |
| Arrastre | `@atlaskit/pragmatic-drag-and-drop` (usa el arrastre nativo) |
| Estado de UI | Zustand |
| Datos | Dexie sobre IndexedDB |
| Pruebas | Vitest, `fake-indexeddb`, Playwright |
| Gestor | npm, Node 22 |

Todo va empaquetado: ni fuentes ni scripts remotos. No agregues dependencias sin justificarlo en la nota de cierre.

## 3. Arquitectura

```
Navegador ──eventos──► platform/ ──► background/ (cola única) ──► core/ (puro)
                                          │                         │ patch
Vistas (ui/) ──comandos por Port──────────┤◄────────────────────────┘
      ▲                                   ├──► storage/ (IndexedDB)
      └────── snapshot y patches ─────────┘
```

| Carpeta | Contiene | Puede importar |
|---|---|---|
| `src/core/` | Modelo, operaciones, reconciliación, importación | Nada fuera de `core/` |
| `src/shared/` | Protocolo de mensajes, preferencias | `core/` |
| `src/platform/` | Único acceso a las APIs del navegador | `core/`, `shared/` |
| `src/storage/` | Dexie | `core/`, `shared/` |
| `src/background/` | Cola, comandos, sincronización, respaldos | Todo menos `ui/` |
| `src/ui/` | React | `core/` , `shared/`, `platform/` |
| `src/entrypoints/` | Puntos de entrada WXT, sin lógica | Todo |

### Invariantes

1. **Un solo escritor.** Solo el background modifica el árbol. Todo evento y comando pasa por una cola secuencial.
2. **Persistir antes de confirmar.** Los nodos cambiados y `rev` se guardan en una misma transacción; después se responde y se emite el patch.
3. **El background puede morir en cualquier momento.** No dependas de variables globales ni de `setTimeout` largos. Registra los listeners de forma síncrona al arrancar.
4. **Guardar antes de cerrar.** Ninguna pestaña se cierra hasta que su nodo guardado esté en disco.
5. **Los IDs del navegador no son identidad.** `tabId` y `windowId` viven solo en `LiveMap`, dentro de `storage.session`, que se vacía al reiniciar el navegador.
6. **El árbol es la fuente de verdad.** Ningún evento del navegador borra nodos, salvo las excepciones de D16. Ante la duda, conserva el nodo como guardado.

## 4. Contratos

T03 los convierte en código. Los nombres son definitivos; los detalles internos no.

### Modelo (`src/core/types.ts`)

```ts
type NodeId = string; // crypto.randomUUID()

interface NodeBase {
  id: NodeId;
  parentId: NodeId | null;   // null solo en la raíz
  childIds: NodeId[];        // el orden del arreglo es el orden visual
  collapsed: boolean;
  customTitle?: string;
  createdAt: number;
  updatedAt: number;
}
interface TabData {
  url: string; title: string; favIconUrl?: string;
  pinned: boolean; active: boolean;
  nativeGroup?: { key: string; title?: string; color?: string };
}
interface WindowData {
  bounds?: { left: number; top: number; width: number; height: number };
  windowState?: 'normal' | 'minimized' | 'maximized' | 'fullscreen';
}
type Saved = { state: 'open' | 'saved'; openAtLastSave: boolean; closedAt?: number };

type TreeNode = NodeBase & (
  | { kind: 'root' }
  | ({ kind: 'window' } & WindowData & Saved)
  | ({ kind: 'tab' } & TabData & Saved)
  | { kind: 'group' }                       // agrupador propio, no el grupo nativo
  | { kind: 'note'; text: string }
  | { kind: 'separator'; style: 'line' | 'double' | 'dots' }
);

interface Tree { rootId: NodeId; rev: number; nodes: Record<NodeId, TreeNode>; }
interface Patch { baseRev: number; rev: number; upserts: TreeNode[]; removes: NodeId[]; }

type Position =
  | { at: 'first-child' | 'last-child'; ref: NodeId }
  | { at: 'before' | 'after'; ref: NodeId };
```

Operaciones puras en `src/core/ops.ts`: reciben `Tree` y devuelven `{ tree, patch, inverse }`. Cada operación produce un árbol válido: una raíz, sin ciclos, y `parentId` coincide con `childIds`.

### Persistencia

- IndexedDB, base `tree-tab-manager`. Tablas: `nodes` (`id`), `meta` (`key`), `undo` (autoincremental, máximo 100), `localBackups` (`name`, `createdAt`), `favicons` (`key`).
- `storage.local`: preferencias.
- `storage.session`: `LiveMap`, intenciones pendientes y estado del último respaldo.

```ts
interface LiveMap { tabs: Record<number, NodeId>; windows: Record<number, NodeId>; }
type Intent =                               // evita malinterpretar nuestros propios eventos
  | { type: 'closing-tab'; tabId: number; nodeId: NodeId; at: number }
  | { type: 'opening-tab'; nodeId: NodeId; url: string; windowId?: number; at: number };
```

### Protocolo (`src/shared/protocol.ts`)

Las vistas se conectan con un Port llamado `tree`.

```ts
type ClientMessage =
  | { type: 'hello'; viewId: string }
  | { type: 'command'; requestId: string; command: Command };
type ServerMessage =
  | { type: 'snapshot'; tree: Tree }
  | { type: 'patch'; patch: Patch }
  | { type: 'result'; requestId: string; ok: true; data?: unknown }
  | { type: 'result'; requestId: string; ok: false; error: { code: string; message: string } };

type Command =
  | { type: 'node.insert'; kind: 'note' | 'group' | 'separator'; position: Position; text?: string }
  | { type: 'node.wrap'; ids: NodeId[]; kind: 'note' | 'group' }   // insertar como padre
  | { type: 'node.edit'; id: NodeId; text: string }
  | { type: 'node.move'; ids: NodeId[]; position: Position }
  | { type: 'node.copy'; ids: NodeId[]; position: Position }
  | { type: 'node.paste'; payload: TreeFragment; position: Position }
  | { type: 'node.delete'; ids: NodeId[] }
  | { type: 'node.flatten'; id: NodeId }
  | { type: 'node.setCollapsed'; ids: NodeId[]; collapsed: boolean }
  | { type: 'node.saveAndClose'; ids: NodeId[] }
  | { type: 'node.activate'; id: NodeId;
      target?: 'default' | 'new-window' | 'last-window'; onlyOpenAtLastSave?: boolean }
  | { type: 'windows.saveAndCloseAll' }
  | { type: 'undo' } | { type: 'redo' }
  | { type: 'backup.now' };
```

`TreeFragment` es una jerarquía anidada y serializable, sin IDs activos. Si una vista recibe un patch cuyo `baseRev` no coincide con su `rev`, vuelve a enviar `hello`. Si el Port se cierra, reconecta con espera creciente.

### Plataforma (`src/platform/types.ts`)

Interfaces: `Tabs`, `Windows`, `NativeGroups`, `Favicons`, `Displays`, `Panel`, `Auth`, `Alarms`, `Commands`, `Action`. Cada una declara `supported: boolean` cuando su soporte varía, y tiene un doble en memoria en `src/platform/fake/` para pruebas.

### Cambiar un contrato

1. Comprueba qué tareas tomadas o terminadas lo usan.
2. Haz el cambio en una rama `contract/<tema>`, sin otro trabajo, junto con sus usos y con este documento.
3. Pasa `npm run verify` e integra antes de continuar tu tarea.

## 5. Navegadores

Los puntos con ⚠ son conocimiento previo o fuentes incompletas: T02, T05 y T13 deben confirmarlos con pruebas o documentación oficial.

| Tema | Chrome / Edge / Brave | Firefox |
|---|---|---|
| Background | Service worker | ⚠ Página de eventos; lo genera WXT |
| Iconos | `_favicon/` con permiso `favicon` | ⚠ `tab.favIconUrl` guardado en caché |
| Panel | `sidePanel` | ⚠ `sidebar_action` |
| Pantallas | `system.display` | ⚠ No existe; validar tamaños mínimos |
| Grupos nativos | `tabGroups` | `tabGroups` desde Firefox 139 |
| OAuth | `launchWebAuthFlow`, `https://<id>.chromiumapp.org/` | `launchWebAuthFlow`; desde Firefox 86 admite `http://127.0.0.1/mozoauth2/<subdominio>`. ⚠ Falta probarlo con Google |
| URLs internas | ⚠ Algunas restringidas | ⚠ Muchas `about:` no se pueden abrir |

- Versión mínima de Firefox: 139, salvo que T02 encuentre motivos para subirla. Fijar un ID propio en `browser_specific_settings.gecko.id` y ⚠ revisar qué declaración de recolección de datos exige Mozilla.
- Permisos base: `storage`, `unlimitedStorage`, `tabs`, `tabGroups`, `identity`, `alarms`. Solo Chromium: `favicon`, `system.display`; `sidePanel` desde T70.
- No pedir `clipboardRead` ni `clipboardWrite`: se usan los eventos `copy`, `cut` y `paste`. No pedir acceso a todos los sitios.

## 6. Riesgos

| Riesgo | Tarea | Plan alterno |
|---|---|---|
| Reiniciar duplica o pierde nodos | T02, T20, T22 | Periodo de gracia y conservar como guardado |
| El token de Drive no se renueva en silencio | T05, T62 | Respaldo local e indicador para reconectar |
| La barra de pestañas rechaza el arrastre | T02, T51 | Documentar la limitación por navegador |
| Una pestaña no se cierra por un aviso `beforeunload` | T41 | Devolver el nodo a `open` |
| El árbol es lento | T31, T72 | Virtualización y selectores por nodo |

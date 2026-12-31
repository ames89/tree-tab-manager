# Tareas

Lee primero [AGENTS.md](../../AGENTS.md). "§" se refiere a [comportamiento.md](comportamiento.md) y "Contratos" a [decisiones.md](decisiones.md).

## Orden y trabajo en paralelo

Las tareas de una misma ola pueden hacerse a la vez. No hace falta esperar a que termine toda la ola: basta con que estén terminadas las dependencias de la tarea.

| Ola | Tareas |
|---|---|
| 1 | T01 |
| 2 | T02, T03, T04, T05, T30 |
| 3 | T10, T11, T13, T31 |
| 4 | T12, T20, T40, T60 |
| 5 | T21, T32, T61 |
| 6 | T22, T33, T34, T35, T41, T52, T53, T62, T63, T70 |
| 7 | T42 |
| 8 | T50, T51 |
| 9 | T64 |
| 10 | T71 |
| 11 | T72 |
| 12 | T73 |

T05 y T62 necesitan credenciales de Google. Si no están, se omiten sin frenar el resto; solo T73 las espera.

---

## Fase 0: base y riesgos

### T01 · Proyecto base
- **Depende de:** nada
- **Archivos:** raíz del proyecto, `src/entrypoints/`, configuración
- **Pasos:**
  1. Crear `develop` desde el commit que contiene este plan, si no existe.
  2. Inicializar WXT con React, TypeScript estricto y Tailwind 4, `srcDir: 'src'`, MV3 para `chrome`, `edge` y `firefox`. Brave usa el paquete de Chrome.
  3. Crear las carpetas de la arquitectura y una regla de ESLint que impida las importaciones no permitidas.
  4. Configurar Vitest y los scripts `dev`, `dev:firefox`, `build` (todos los navegadores), `lint`, `typecheck`, `test`, `zip` y `verify` (lint + typecheck + test + build).
  5. Generar una clave propia para fijar el ID en Chromium: la pública va en el manifest, la privada fuera del repo. Definir el ID de Firefox.
  6. Agregar `.gitignore` y dejar de versionar `.DS_Store`.
- **Lista cuando:** `npm ci && npm run verify` pasa en una copia limpia; la extensión abre una página de prueba en Chrome y Firefox; una importación prohibida hace fallar el lint.

### T02 · Pruebas de riesgo en navegadores
- **Depende de:** T01
- **Archivos:** `docs/plan/hallazgos/T02.md`; el código de prueba no se integra
- **Pasos:** en Chrome, Edge, Brave y Firefox:
  1. Arrastrar un enlace desde una página de la extensión a la barra de pestañas y a la de direcciones. Anotar formatos de datos y eventos resultantes.
  2. Reiniciar con "continuar donde lo dejaste" y también forzando el cierre. Registrar IDs, orden y tiempos de eventos, y si `storage.session` se vacía.
  3. Detener el background y comprobar qué eventos lo despiertan.
  4. Registrar los eventos de reabrir una pestaña cerrada y de abrir la misma URL a mano, para poder distinguirlos (§2).
  5. Confirmar los puntos ⚠ de "Navegadores", salvo OAuth.
- **Lista cuando:** hay una tabla de resultados por navegador, un periodo de gracia recomendado con datos, y `decisiones.md` §5 está corregido. Un navegador no disponible se anota como **no probado**.

### T03 · Contratos y dobles de prueba
- **Depende de:** T01
- **Archivos:** `src/core/types.ts`, `src/shared/`, `src/platform/types.ts`, `src/platform/fake/`, `src/core/testing/`
- **Pasos:** escribir los contratos; definir `TreeFragment`, las preferencias y sus valores iniciales; crear dobles en memoria que emitan eventos como el navegador; crear un generador de árboles de prueba, incluido uno de 5.000 nodos, y `assertValidTree`.
- **Lista cuando:** los tipos compilan; los dobles simulan abrir, mover y cerrar pestañas y ventanas con pruebas; `assertValidTree` detecta ciclos, huérfanos y padres incoherentes.

### T04 · CI y pruebas E2E
- **Depende de:** T01
- **Archivos:** `.github/workflows/ci.yml`, `e2e/`, `playwright.config.ts`
- **Pasos:** cargar la extensión compilada en Chromium con un perfil temporal; crear utilidades para abrir páginas locales, leer el árbol, detener el background y reiniciar con el mismo perfil. CI ejecuta `verify` y E2E en trabajos paralelos. No crear un flujo de publicación.
- **Lista cuando:** `npm run test:e2e` pasa con una prueba de humo y no usa ningún perfil personal. Investigar y documentar qué se puede automatizar en Firefox; lo demás va a una lista manual en `e2e/MANUAL.md`.

### T05 · Prueba de autorización con Google · REQUIERE PERSONA
- **Depende de:** T01
- **Archivos:** `docs/plan/hallazgos/T05.md`
- **Se necesita:** proyecto de Google Cloud con Drive API, pantalla de consentimiento, usuario de prueba y cliente OAuth con las direcciones de retorno. El agente entrega los valores exactos que hay que registrar.
- **Pasos:** probar `launchWebAuthFlow` con `drive.appdata` en cada navegador; medir la duración del token; probar la renovación con `interactive: false`; revisar la documentación vigente de Google sobre el flujo recomendado. No incluir un `client_secret` en la extensión.
- **Lista cuando:** hay un flujo elegido con evidencia por navegador, incluidas sus limitaciones.

---

## Fase 1: núcleo

### T10 · Operaciones del árbol
- **Depende de:** T03
- **Archivos:** `src/core/ops.ts`, `src/core/queries.ts`, `src/core/patch.ts`
- **Pasos:** insertar, envolver, editar, mover, copiar, pegar, borrar, aplanar, colapsar y marcar guardado o abierto; aplicar patches; consultas de recorrido, ancestros, protección (§2) y orden real de pestañas (§1); texto especial (§1).
- **Lista cuando:** hay pruebas de cada operación y pruebas con secuencias aleatorias que verifican `assertValidTree` y que aplicar `inverse` devuelve el árbol original. No se puede mover un nodo dentro de sí mismo.

### T11 · Persistencia
- **Depende de:** T03
- **Archivos:** `src/storage/`
- **Pasos:** esquema Dexie versionado; cargar el árbol; guardar un patch con `rev` en una transacción; tablas de deshacer, respaldos e iconos; crear la raíz en el primer uso; detectar y reparar referencias rotas sin descartar nodos.
- **Lista cuando:** una transacción fallida no deja cambios parciales; un árbol dañado se repara conservando todos los nodos; cargar 5.000 nodos está medido y anotado.

### T12 · Motor del background
- **Depende de:** T10, T11
- **Archivos:** `src/background/engine/`, `src/entrypoints/background.ts`
- **Pasos:** cola secuencial; ejecución de los comandos que solo afectan al árbol; Port con snapshot y patches; deshacer y rehacer persistentes; errores con código estable. Exponer un registro de manejadores para que otras tareas agreguen comandos y eventos en archivos propios.
- **Lista cuando:** comandos simultáneos de dos vistas producen un árbol válido e idéntico en ambas; detener el background entre comandos no pierde cambios confirmados; un comando con error no bloquea la cola.

### T13 · Adaptadores de navegador
- **Depende de:** T02, T03
- **Archivos:** `src/platform/chromium/`, `src/platform/firefox/`, `src/platform/index.ts`
- **Pasos:** implementar las interfaces, menos `Auth` (T62) y `Panel` (T70); excluir incógnito; normalizar eventos; elegir el adaptador al compilar.
- **Lista cuando:** la misma batería de pruebas pasa para el doble y, en E2E, para Chromium; Firefox compila sin permisos exclusivos de Chromium y sus diferencias están verificadas o en `e2e/MANUAL.md`.

---

## Fase 2: sincronización

### T20 · Algoritmo de reconciliación
- **Depende de:** T02, T10
- **Archivos:** `src/core/reconcile.ts`
- **Pasos:** función pura según §4 que recibe árbol y estado real, y devuelve patch, `LiveMap` y pendientes.
- **Lista cuando:** hay pruebas de URLs repetidas, ventanas casi iguales, pestañas nuevas y faltantes, restauración gradual, navegador vacío e idempotencia; ningún caso pierde nodos.

### T21 · Sincronización en vivo
- **Depende de:** T12, T13
- **Archivos:** `src/background/sync/`
- **Pasos:** convertir eventos en operaciones según §1 y §2; mantener `LiveMap`; usar intenciones para reconocer cambios propios; mover pestañas reales cuando se mueven nodos; excluir la ventana de la vista.
- **Lista cuando:** pasan pruebas E2E de abrir, navegar, mover, separar, unir y cerrar; cerrar una pestaña o ventana fuera de la extensión nunca borra su nodo, salvo las excepciones de §2; reabrir una pestaña cerrada no duplica su nodo; mover en el árbol no crea ciclos de eventos; 100 pestañas abiertas de golpe terminan en el orden correcto.

### T22 · Arranque y reinicio
- **Depende de:** T20, T21
- **Archivos:** `src/background/startup/`
- **Pasos:** distinguir misma sesión de reinicio; poner en espera los eventos durante la carga; aplicar el periodo de gracia; cubrir instalación, actualización y recarga de la extensión.
- **Lista cuando:** E2E reinicia el navegador y simula una caída con 3 ventanas y notas, sin duplicar ni perder nodos; pasa también si el background se detiene durante la gracia.

---

## Fase 3: vista

### T30 · Sistema visual
- **Depende de:** T01
- **Archivos:** `src/ui/components/`, `src/ui/theme/`, `src/ui/i18n/`
- **Pasos:** configurar shadcn/ui con Base UI; variables de color para claro, oscuro y sistema; tipografía, espaciado compacto, iconos, diálogo, menú, aviso y tooltip; infraestructura de traducción es/en que rechace claves faltantes. Página interna de muestra, excluida de producción.
- **Lista cuando:** los componentes se ven bien en ambos temas, se usan con teclado y cumplen contraste AA; no hay recursos remotos.

### T31 · Componente del árbol
- **Depende de:** T03, T30
- **Archivos:** `src/ui/tree/`
- **Pasos:** aplanar los nodos visibles; virtualizar; filas por tipo con líneas de jerarquía, icono, título y estado; cursor y selección múltiple; roles ARIA de árbol. Usar datos de prueba, sin conexión al background.
- **Lista cuando:** con 5.000 nodos expandidos el scroll es fluido, con medición anotada; cambiar un nodo no vuelve a dibujar todas las filas; los títulos largos y vacíos se ven correctamente.

### T32 · Conexión de la vista
- **Depende de:** T12, T31
- **Archivos:** `src/ui/client/`, `src/entrypoints/tree/`
- **Pasos:** cliente del Port con reconexión; almacén Zustand que aplica patches; estados de carga y error; barra principal con espacios para otras tareas; menú contextual y registro de acciones reutilizable por teclado y menús.
- **Lista cuando:** dos vistas se mantienen iguales; detener el background no exige recargar; un salto de `rev` se recupera con un snapshot.

### T33 · Edición, notas, grupos y separadores
- **Depende de:** T32
- **Archivos:** `src/ui/edit/`
- **Pasos:** edición en línea y en diálogo; crear en todas las posiciones de §5; texto especial; cancelar con `Esc`. Registrar acciones; las teclas se asignan en T50.
- **Lista cuando:** una nota recién creada y cancelada no deja un nodo vacío; funciona la escritura con acentos y con métodos de entrada compuestos; un patch recibido no interrumpe la edición.

### T34 · Navegación de la vista
- **Depende de:** T32
- **Archivos:** `src/ui/navigation/`
- **Pasos:** colapsar, expandir todo y deshacer la expansión; auto-scroll configurable a la ventana activa; deshacer scroll; siguiente ventana abierta; vista clonada.
- **Lista cuando:** el auto-scroll no se mueve mientras se edita o arrastra; la vista clonada comparte cambios y mantiene su propio scroll.

### T35 · Icono y apertura de la vista
- **Depende de:** T21, T32
- **Archivos:** `src/background/view-window/`
- **Pasos:** abrir o enfocar una sola vista principal; resaltar la ventana de origen; recordar tamaño y posición; tooltip con totales; abrir al iniciar si está activado.
- **Lista cuando:** pulsar el icono varias veces seguidas no crea vistas duplicadas; el tooltip es correcto tras reiniciar.

---

## Fase 4: guardar y restaurar

### T40 · Plan de restauración
- **Depende de:** T10
- **Archivos:** `src/core/restore-plan.ts`
- **Pasos:** función pura que, dado un nodo y una opción de §3, devuelve ventanas y pestañas a crear, orden, activas, fijadas, grupos nativos, lotes y posición válida.
- **Lista cuando:** hay pruebas para todos los casos de §3, incluidas pantallas desconectadas y `onlyOpenAtLastSave`.

### T41 · Guardar, cerrar y borrar
- **Depende de:** T21
- **Archivos:** `src/background/close/`
- **Pasos:** implementar la tabla de §2, los comandos globales y la confirmación de `Q`; revertir si el navegador no cierra una pestaña.
- **Lista cuando:** E2E cubre cada fila de la tabla; los comandos funcionan sin la vista abierta; si falla el guardado no se cierra nada; `beforeunload` deja el nodo abierto.

### T42 · Restaurar
- **Depende de:** T22, T40, T41
- **Archivos:** `src/background/restore/`
- **Pasos:** ejecutar el plan con intenciones; reutilizar los nodos; confirmar cantidades grandes; informar fallos individuales; conectar clics y doble clic.
- **Lista cuando:** guardar y restaurar una ventana con jerarquía, notas, fijadas y grupo nativo conserva todo y no duplica nodos; un doble clic repetido no abre dos veces la pestaña.

---

## Fase 5: interacción

### T50 · Teclado
- **Depende de:** T33, T34, T42
- **Archivos:** `src/core/shortcuts.ts`, `src/ui/keyboard/`
- **Pasos:** tabla única de atajos por plataforma según §5; reasignación con detección de conflictos; ayuda visible. Conectar las acciones existentes; las de T51 a T53 y T61 se conectan si ya están, o lo hace esa tarea después.
- **Lista cuando:** hay una prueba por fila para Windows/Linux y Mac; nada actúa al editar texto; se puede salir del árbol con el teclado.

### T51 · Arrastrar y soltar
- **Depende de:** T02, T32, T42
- **Archivos:** `src/ui/dnd/`
- **Pasos:** mover antes, después o dentro; selección múltiple; copiar con tecla; desplazamiento automático; arrastrar entre vistas; aceptar `TreeFragment` externos; arrastrar a la barra de pestañas según T02 y vincular la pestaña creada con su nodo.
- **Lista cuando:** soltar dentro de sí mismo está bloqueado; el indicador coincide con el resultado; arrastrar entre dos vistas no duplica; las limitaciones por navegador están documentadas.

### T52 · Portapapeles
- **Depende de:** T32
- **Archivos:** `src/ui/clipboard/`
- **Pasos:** eventos `copy`, `cut` y `paste` con formato propio, HTML y texto con sangría; pegar URLs crea pestañas guardadas y pegar otro texto crea notas; validar todo contenido pegado.
- **Lista cuando:** copiar y pegar conserva la jerarquía con IDs nuevos; cortar no elimina el origen hasta pegar; el HTML pegado nunca se ejecuta; no se piden permisos.

### T53 · Imprimir
- **Depende de:** T32
- **Archivos:** `src/entrypoints/print/`, `src/ui/print/`
- **Pasos:** página separada sin virtualización que respeta lo colapsado y usa colores aptos para papel.
- **Lista cuando:** un árbol de 1.000 nodos se imprime completo y legible.

---

## Fase 6: respaldos y opciones

### T60 · Formatos de respaldo e importación
- **Depende de:** T10
- **Archivos:** `src/core/backup/`
- **Pasos:** serializar y validar `BackupFile`; importar `.tree` según §7; convertir ambos en `TreeFragment`.
- **Lista cuando:** exportar e importar conserva el contenido; hay pruebas con archivos creados a mano: completos, incompletos, dañados y maliciosos. Si la persona entrega un archivo real, probarlo sin agregarlo al repo.

### T61 · Respaldo local y automático
- **Depende de:** T12, T60
- **Archivos:** `src/background/backup/`
- **Pasos:** crear, listar, leer y borrar; límite de 20; alarma de 24 horas; estado del último intento; interfaz de destino que T62 implementará para Drive.
- **Lista cuando:** la alarma sobrevive a la detención del background; un respaldo atrasado se ejecuta al iniciar una sola vez; un fallo no borra respaldos anteriores.

### T62 · Google Drive · REQUIERE PERSONA
- **Depende de:** T05, T61
- **Archivos:** `src/background/drive/`, implementación de `Auth` en `src/platform/`
- **Pasos:** conectar y desconectar; subir, listar, leer y borrar con la API v3; límites de §6; reintentos con espera; `client_id` por configuración de compilación.
- **Lista cuando:** pasan pruebas con respuestas simuladas de éxito, 401, 403, 429 y sin red; funciona con una cuenta de prueba en cada navegador disponible; el token no aparece en registros ni en respaldos.

### T63 · Página de opciones
- **Depende de:** T32, T61
- **Archivos:** `src/entrypoints/options/`, `src/ui/options/`, `src/ui/backup-status/`
- **Pasos:** pestañas de §8, About, indicador y botón "Backup Now". La sección de Drive muestra "no configurado" si falta el `client_id`; usa la interfaz de destino de T61, así que no espera a T62.
- **Lista cuando:** los cambios se aplican sin recargar las vistas; borrar respaldos pide confirmación; los colores funcionan en ambos temas.

### T64 · Visor e importación por arrastre
- **Depende de:** T51, T60, T63
- **Archivos:** `src/entrypoints/viewer/`, `src/ui/viewer/`
- **Pasos:** abrir archivos propios, `.tree` y respaldos en modo de solo lectura; arrastrar la raíz o una parte a la vista; ofrecer también un botón "Importar todo".
- **Lista cuando:** un respaldo se recupera en un perfil limpio; importar dos veces crea dos copias sin conflictos; ver un archivo no modifica el árbol.

---

## Fase 7: cierre

### T70 · Panel lateral
- **Depende de:** T13, T32
- **Archivos:** `src/entrypoints/sidepanel/`, implementación de `Panel` en `src/platform/`
- **Pasos:** mostrar la misma vista en `sidePanel` y en la barra lateral de Firefox; adaptar la barra a 320 px.
- **Lista cuando:** el panel y la ventana se mantienen sincronizados; el icono sigue abriendo la ventana.

### T71 · Traducciones y textos
- **Depende de:** T33, T34, T35, T41, T42, T50, T51, T52, T53, T63, T64, T70
- **Archivos:** `src/ui/i18n/`, `_locales`, ayuda
- **Lista cuando:** no quedan textos fijos en el código; español e inglés están completos, incluido el manifest; los textos largos no rompen el diseño.

### T72 · Accesibilidad, rendimiento y seguridad
- **Depende de:** T22, T71
- **Archivos:** correcciones acotadas donde se encuentren problemas
- **Pasos:** revisar con lector de pantalla y solo teclado; medir con 5.000 y 20.000 nodos; revisar permisos, política de seguridad de contenido, validación de mensajes y de archivos.
- **Lista cuando:** no hay fallos graves de accesibilidad automáticos; las mediciones están anotadas; cada permiso tiene una justificación escrita.

### T73 · Verificación final y paquetes
- **Depende de:** T62, T72
- **Archivos:** `README.md`, `docs/`, `e2e/MANUAL.md`
- **Pasos:** recorrer el README original línea por línea en cada navegador; generar paquetes; escribir instalación, privacidad y limitaciones; mover la especificación original a `docs/especificacion-original.md` y escribir un README de proyecto. Explicar la firma de Mozilla para instalar en Firefox.
- **Lista cuando:** cada función del README está marcada como probada, limitada o no probada en cada navegador, y los paquetes se instalan en perfiles limpios.

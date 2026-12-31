# Guía para agentes

Tree Tab Manager: extensión para Chrome, Edge, Brave y Firefox que muestra ventanas y pestañas como un árbol editable. Se construye desde cero siguiendo un plan por tareas.

## Qué leer, en este orden

1. [docs/plan/decisiones.md](docs/plan/decisiones.md): stack, arquitectura, contratos y reglas.
2. [docs/plan/tareas.md](docs/plan/tareas.md): tu tarea, sus dependencias y su criterio de cierre.
3. [docs/plan/comportamiento.md](docs/plan/comportamiento.md): solo las secciones que cite tu tarea.
4. Las notas de tus dependencias en `docs/plan/done/`.

El `README.md` es la especificación original. Si contradice a `decisiones.md` o a `comportamiento.md`, mandan esos dos.

## Cómo tomar una tarea

La rama de integración es `develop`. Una tarea está **terminada** si existe `docs/plan/done/<ID>.md` en `develop`, **tomada** si existe la rama `task/<ID>`, y **disponible** si no está tomada y todas sus dependencias están terminadas.

```sh
git ls-tree --name-only develop docs/plan/done/   # terminadas
git branch --list 'task/*'                        # tomadas
git worktree add ../ttm-T10 -b task/T10 develop   # tomar T10
```

El último comando falla si otro agente ya creó la rama: en ese caso elige otra tarea. Esto coordina a agentes que comparten este repositorio local. Si trabajan en clones distintos, una persona debe asignar las tareas.

## Cómo trabajar

1. Haz solo lo que pide la tarea y modifica solo los archivos que tiene asignados. Si necesitas otro archivo, explica por qué en la nota de cierre.
2. No cambies los contratos (`src/core/types.ts`, `src/shared/protocol.ts`, `src/platform/types.ts`) dentro de otra tarea. Si uno no alcanza, sigue "Cambiar un contrato" en `decisiones.md`.
3. Escribe pruebas junto con el código.
4. Consulta la documentación actual de cada librería antes de usarla; no confíes en la memoria para APIs o versiones.

## Cómo cerrar una tarea

1. Cumple cada punto de "Lista cuando" y ejecuta `npm run verify`. Desde T04, también las pruebas E2E relacionadas.
2. Crea `docs/plan/done/<ID>.md` con: qué se hizo, archivos principales, comandos ejecutados y su resultado, desviaciones del plan, y qué debe saber la siguiente tarea. Si algo no se pudo probar, dilo.
3. Haz commit en tu rama, trae los cambios de `develop`, repite `npm run verify` e integra en `develop`. Integra un agente a la vez.
4. Elimina tu worktree. Conserva la rama.

## Límites

- No hagas push, no publiques en tiendas ni crees releases sin permiso explícito de la persona dueña del repo.
- No copies código, imágenes, textos, claves ni `client_id` de commits anteriores: parecen provenir de otra extensión. Lo necesario para importar sus archivos está en `comportamiento.md`.
- No guardes secretos en el repo.
- Prueba siempre con perfiles de navegador nuevos y desechables, nunca con el perfil personal. Hay funciones que cierran todas las ventanas.
- Si una tarea está marcada **REQUIERE PERSONA**, detente y pide lo que falta.
- Si te bloqueas, escribe `docs/plan/hallazgos/<ID>-bloqueo.md` en tu rama con lo que probaste e informa. No marques la tarea como terminada.

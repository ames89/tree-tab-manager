una extensión de Chrome (Manifest V3) que muestra las ventanas y pestañas abiertas como un árbol editable. Permite guardar y cerrar partes del navegador, restaurarlas después y respaldar el árbol en Google Drive.

Árbol de ventanas y pestañas
Refleja en tiempo real las ventanas y pestañas abiertas, y escucha eventos de creación, cierre, movimiento, activación y cambio de foco.
Tipos de nodo: pestaña abierta, pestaña guardada, ventana, grupo, nota de texto y separador.
Grupos: Shift+G, o empezar una nota con 2G .
Notas: Ins, Shift+Ins (como padre), Alt+Ins (primer hijo), Shift+Enter y Enter (hermanas), Alt+Enter (al final del árbol).
Separadores: L, o un texto de ----, ==== o .....
Editar títulos y notas en línea o en un diálogo (F2).
Colapsar o expandir cada nodo, expandir todo y deshacer la expansión.
Reorganizar con el teclado (Tab/Shift+Tab para cambiar de nivel, Ctrl+flechas para mover, Home/End) o arrastrando. Al arrastrar, Ctrl o Alt copia la jerarquía.
Cortar, copiar y pegar jerarquías (Ctrl+X/C/V). La primera vez pide permiso de portapapeles.
Aplanar la jerarquía de pestañas (/) y mover una ventana o grupo al final del árbol (E).
Arrastrar un nodo de pestaña a la barra de pestañas o a la barra de direcciones de Chrome.
Abrir enlaces en una nueva ventana (Shift+clic) o en la última ventana (Ctrl+clic).
Vista clonada (C), ir a la siguiente ventana abierta (W), deshacer el scroll (S), cerrar todas las ventanas abiertas (Q) e imprimir el árbol (Ctrl+P).
Opciones de comportamiento: activar nodos con un clic, auto-scroll a la ventana activa (desactivable) y abrir la vista al iniciar Chrome.
Colores personalizables para títulos (guardados, abiertos, activo y notas), y un tema claro experimental.
El icono de la extensión abre o enfoca la vista y resalta la ventana actual. Su tooltip muestra el número de pestañas y ventanas.
Guardar, cerrar y restaurar
Comandos de teclado (asignables en chrome://extensions/shortcuts), que funcionan sin abrir la vista: guardar y cerrar la pestaña actual, la ventana actual, o todas las ventanas.
En la vista: Retroceso guarda y cierra el nodo, Supr lo borra, y doble clic o Espacio lo restaura. Alt+doble clic restaura solo las pestañas que estaban abiertas en el último guardado.
Al borrar una ventana abierta, se cierran solo las pestañas sin notas. Las que tienen notas se conservan.
El árbol se guarda en IndexedDB y persiste entre reinicios.
Respaldos
Google Drive: se autoriza con OAuth y el alcance drive.appdata, que es la carpeta privada de la app. Guarda hasta 30 archivos.
Respaldo manual con "Backup Now" (opcional en la barra; atajo Ctrl+B).
Respaldo automático cada 24 horas.
Un indicador en la barra inferior muestra si el último intento fue exitoso, fallido o si no hubo intento desde el último inicio.
Local: "Backup Now" también crea un JSON en el almacenamiento de la extensión (d-backup-*.json, máximo 20).
Exportar e importar: Opciones permite exportar el árbol a un archivo y verlo en un visor. Para restaurar, se arrastra la raíz o una sub-jerarquía de un respaldo o archivo a la ventana principal.
Etiqueta por equipo para distinguir respaldos (por ejemplo, "trabajo" o "casa").
Se pueden borrar respaldos desde la lista de Opciones.
Opciones y About
Opciones tiene tres pestañas: Backup, General y Colors.
About muestra la versión y un enlace a la tienda de Chrome.
Permisos y privacidad
Permisos: storage, tabs, unlimitedStorage, favicon, identity y system.display. Opcionales: clipboardRead y clipboardWrite.
En el código que revisé, el único servicio externo es la API de Google Drive, y solo se usa si se autoriza.

# Pliego en Cloudflare

El sitio de Vercel conserva su dominio. El Worker sustituye la API de Railway cuando se cambia VITE_API_URL. No cambiar el origen hasta completar la comprobación. La base de datos D1 permanece privada. El respaldo portátil es JSON Pliego versión 2.

## Preparación

1. Con Node 24, en cloudflare, ejecutar `npm install` y `npm test`. El compilador reutiliza las rutas y el esquema de backend/src. La prueba usa SQLite de Node con una interfaz de prueba equivalente a D1. No contacta con producción.
2. Desplegar con `npm run deploy` en la cuenta de Cloudflare Free o conectar Workers Builds con esta carpeta como raíz, Node 24 y comando `npx wrangler deploy`. El build de Wrangler ejecuta las pruebas. Confirmar que DB corresponde a una D1 nueva y fijar database_id de esa base antes de promover cambios posteriores. No habilitar vistas previas con acceso a los secretos de producción.
3. Configurar PLIEGO_PASSWORD como secreto del Worker, una contraseña única y aleatoria de al menos 16 caracteres ASCII sin espacios. Configurar GROK_API_KEY como secreto para las funciones de IA si se necesitan. No introducir claves en Git, variables VITE ni logs. ALLOW_IMPORT=yes solo durante la transferencia. APP_ORIGIN debe coincidir exactamente con el origen HTTPS del cliente de producción.
4. Abrir la URL del Worker terminada en /migration. Pausar ediciones en el origen. Usar la contraseña de Pliego en Railway y la del Worker en sus respectivos campos. La página descarga la copia desde el navegador y solo envía los datos a la nueva API. Conservar el archivo privado. No subirlo a GitHub.
5. Importar y verificar. Se crea el esquema sin eliminar registros. La importación exige una base vacía y se ejecuta en un lote transaccional. La verificación compara los valores de cada fila ordenada por clave. Se admiten versiones anteriores sin las dos tablas de narrativas, que se crean vacías. Una verificación fallida impide el cambio de origen. Ante un fallo mantener el origen y revisar el destino sin vaciarlo.
6. Quitar ALLOW_IMPORT, probar acceso, libros, citas, notas, sesiones, escritura, exportación y funciones de IA. En Vercel establecer VITE_API_URL en el origen del Worker sin /api y volver a desplegar. Verificar en iPhone. No retirar Railway hasta verificar una segunda copia independiente. Para revertir sin perder cambios, suspender escrituras, exportar primero el nuevo estado y conciliar cualquier diferencia antes de volver al origen anterior.
7. Restaurar sobre bases nuevas. El reemplazo destructivo de una base activa se rechaza. Comprobar volumen y tiempos de CPU de la cuenta gratuita en cada migración. Las preferencias del navegador permanecen en el dispositivo.

## Portabilidad

Descargar una exportación completa de Pliego tras la verificación. Ejecutar `python3 supabase.py /ruta/privada/respaldo.json /ruta/privada/pliego.sql` desde esta carpeta. Se valida la copia con SQLite antes de crear un SQL transaccional para un esquema nuevo y privado llamado pliego. Incluye claves, relaciones, secuencias, comprobación de conteos y RLS sin políticas públicas. Probar primero en un proyecto Supabase de prueba. El SQL contiene información privada. Una futura API para PostgreSQL requerirá adaptar las consultas y permisos, y validar las lecturas antes de cambiar el sitio.

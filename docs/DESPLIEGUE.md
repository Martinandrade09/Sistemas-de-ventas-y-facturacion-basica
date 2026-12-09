# Despliegue de TechPOS

El Dockerfile de la raíz compila React y sirve la web y la API PHP en el mismo dominio. La API está en `/api/` y el contenedor escucha en el puerto 80. La publicación usa el HTTPS del proveedor.

En Railway, `railway.toml` define un comando previo al despliegue que prepara las tablas y los roles en la base indicada por `DB_NAME`. El comando crea la cuenta de administrador si se configuran `TECHPOS_ADMIN_USER` y `TECHPOS_ADMIN_PASSWORD`, y la cuenta de cajero si se configuran `TECHPOS_CASHIER_USER` y `TECHPOS_CASHIER_PASSWORD`. Las cuentas existentes conservan su contraseña.

## Configurar el alojamiento

1. Crea un servicio MySQL 8 con almacenamiento persistente y comunicación privada con TechPOS.
2. En una base nueva, aplica `database/schema.sql` con el usuario de provisión. El esquema crea y selecciona la base `sistema_ventas`.
3. Configura el servicio web para construir el Dockerfile de la raíz. Asigna al servicio las variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` y `DB_PASS`. Usa el host privado de MySQL y un usuario de aplicación con acceso solo a `sistema_ventas`.
4. Configura el puerto de destino 80 y la comprobación de disponibilidad `/healthz`. La ruta verifica que PHP se puede conectar a MySQL y que existe la tabla de roles.
5. Mantén una sola réplica web. Las sesiones PHP se guardan en el contenedor y se reinician al reemplazarlo.

## Crear la primera cuenta y acceder

En una base nueva, ejecuta este comando dentro del contenedor web. Proporciona la contraseña por la entrada estándar desde el mecanismo de secretos del alojamiento, al ejecutar el comando.

```text
php /opt/techpos/deploy/create-admin.php nombre_del_administrador
```

El script inicializa los roles Administrador y Cajero, y crea la cuenta Administrador. Si el nombre ya existe, conserva la contraseña existente. El contenedor no ejecuta los archivos de datos de prueba.

Abre el dominio HTTPS que asignó el proveedor e inicia sesión con la cuenta creada o con una cuenta activa de la base migrada.

## Cargar el catálogo anterior para una demostración

Configura `TECHPOS_IMPORT_PREVIOUS_CATALOG=1` en el servicio web y despliega con la cuenta de administrador configurada. La carga se ejecuta una vez por base de datos. Agrega los códigos de producto y las identificaciones de clientes de demostración que aún falten y registra una entrada de inventario para cada producto nuevo.

<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../backend/config/Database.php';

function importPreviousCatalog(PDO $database): void
{
    $products = [
        ['PC-001', 'Portátil Core i5 16 GB', 'Computadores', 2450000, 8, 2],
        ['PC-002', 'Computador de escritorio Ryzen 5', 'Computadores', 2150000, 5, 2],
        ['PC-003', 'Portátil básico 8 GB', 'Computadores', 1650000, 6, 2],
        ['PER-001', 'Mouse inalámbrico', 'Periféricos', 45000, 30, 5],
        ['PER-002', 'Teclado mecánico', 'Periféricos', 180000, 12, 3],
        ['PER-003', 'Monitor 24 pulgadas', 'Periféricos', 520000, 10, 2],
        ['ALM-001', 'SSD 480 GB', 'Almacenamiento', 155000, 18, 4],
        ['ALM-002', 'SSD NVMe 1 TB', 'Almacenamiento', 310000, 10, 3],
        ['ALM-003', 'Memoria USB 64 GB', 'Almacenamiento', 38000, 35, 6],
        ['COM-001', 'Memoria RAM DDR4 8 GB', 'Componentes', 110000, 20, 5],
        ['COM-002', 'Fuente de poder 600 W', 'Componentes', 220000, 8, 2],
        ['COM-003', 'Tarjeta gráfica básica', 'Componentes', 890000, 4, 2],
        ['ACC-001', 'Audífonos con micrófono', 'Accesorios', 85000, 20, 4],
        ['ACC-002', 'Base refrigerante para portátil', 'Accesorios', 75000, 12, 3],
        ['ACC-003', 'Cable HDMI 2 metros', 'Accesorios', 25000, 40, 8],
    ];
    $clients = [
        ['DEMO-CLI-006', 'Sofía', 'Mendoza', '0000000001'],
        ['DEMO-CLI-007', 'Mateo', 'Rojas', '0000000002'],
        ['DEMO-CLI-008', 'Camila', 'Vargas', '0000000003'],
    ];

    $database->exec('CREATE TABLE IF NOT EXISTS migraciones_datos (
        nombre VARCHAR(100) PRIMARY KEY
    ) ENGINE=InnoDB');
    $database->beginTransaction();
    try {
        $migration = $database->exec("INSERT INTO migraciones_datos (nombre)
            VALUES ('catalogo-anterior-y-clientes-demo') ON DUPLICATE KEY UPDATE nombre = nombre");
        if ($migration === 0) {
            $database->commit();
            return;
        }

        $admin = $database->prepare("SELECT u.id_usuario FROM usuarios u
            JOIN roles r USING (id_rol) WHERE u.usuario = ? AND r.nombre = 'ADMINISTRADOR'");
        $admin->execute([getenv('TECHPOS_ADMIN_USER')]);
        $adminId = $admin->fetchColumn();
        if ($adminId === false) {
            throw new RuntimeException('Falta el administrador para registrar las entradas de inventario.');
        }

        $category = $database->prepare('INSERT INTO categorias (nombre) VALUES (?)
            ON DUPLICATE KEY UPDATE nombre = nombre');
        $findCategory = $database->prepare('SELECT id_categoria FROM categorias WHERE nombre = ?');
        $product = $database->prepare('INSERT INTO productos
            (codigo, nombre, id_categoria, precio_venta, stock_actual, stock_minimo)
            VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE codigo = codigo');
        $movement = $database->prepare("INSERT INTO movimientos_inventario
            (id_producto, id_usuario, cantidad, tipo, motivo)
            VALUES (?, ?, ?, 'ENTRADA', 'Carga del catálogo anterior')");
        $productsAdded = 0;
        foreach ($products as [$code, $name, $categoryName, $price, $stock, $minimum]) {
            $category->execute([$categoryName]);
            $findCategory->execute([$categoryName]);
            $product->execute([$code, $name, $findCategory->fetchColumn(), $price, $stock, $minimum]);
            if ($product->rowCount() === 1) {
                $movement->execute([$database->lastInsertId(), $adminId, $stock]);
                $productsAdded++;
            }
        }

        $client = $database->prepare('INSERT INTO clientes (identificacion, nombres, apellidos, telefono)
            VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE identificacion = identificacion');
        $clientsAdded = 0;
        foreach ($clients as $clientData) {
            $client->execute($clientData);
            $clientsAdded += $client->rowCount();
        }

        $database->commit();
        fwrite(STDOUT, "Carga del catálogo anterior completada. Productos nuevos: {$productsAdded}. Clientes nuevos: {$clientsAdded}.\n");
    } catch (Throwable $exception) {
        if ($database->inTransaction()) {
            $database->rollBack();
        }
        throw $exception;
    }
}

try {
    $database = Database::getConnection();
    $schema = file_get_contents(__DIR__ . '/../database/schema.sql');
    if ($schema === false) {
        throw new RuntimeException('Falta el esquema de TechPOS.');
    }
    $sql = preg_replace('/^\s*--[^\r\n]*/m', '', $schema);
    foreach (explode(';', $sql ?? '') as $statement) {
        $statement = trim($statement);
        if (str_starts_with($statement, 'CREATE TABLE IF NOT EXISTS ')) {
            $database->exec($statement);
        }
    }
    $database->exec("INSERT IGNORE INTO roles (nombre) VALUES ('ADMINISTRADOR'), ('CAJERO')");

    $accountEnvironments = [
        'ADMINISTRADOR' => 'TECHPOS_ADMIN',
        'CAJERO' => 'TECHPOS_CASHIER',
    ];
    $insertAccount = $database->prepare(
        'INSERT IGNORE INTO usuarios (usuario, password_hash, id_rol)
         SELECT :usuario, :hash, id_rol FROM roles WHERE nombre = :rol'
    );
    $findAccountRole = $database->prepare(
        'SELECT roles.nombre FROM usuarios JOIN roles USING (id_rol) WHERE usuarios.usuario = :usuario'
    );

    foreach ($accountEnvironments as $role => $environmentPrefix) {
        $username = getenv($environmentPrefix . '_USER');
        $password = getenv($environmentPrefix . '_PASSWORD');
        if ($username === false && $password === false) {
            continue;
        }
        if ($username === false || $password === false) {
            throw new RuntimeException("Falta configurar la cuenta inicial de {$role}.");
        }
        if (preg_match('/\A[A-Za-z0-9_.-]{3,50}\z/', $username) !== 1 ||
            strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0")) {
            throw new RuntimeException("La cuenta inicial de {$role} tiene una configuración inválida.");
        }

        $insertAccount->execute([
            'usuario' => $username,
            'hash' => password_hash($password, PASSWORD_BCRYPT),
            'rol' => $role,
        ]);
        $findAccountRole->execute(['usuario' => $username]);
        if ($findAccountRole->fetchColumn() !== $role) {
            throw new RuntimeException("No se pudo confirmar el rol de la cuenta inicial de {$role}.");
        }
        fwrite(STDOUT, "Cuenta {$role} disponible.\n");
    }

    if (getenv('TECHPOS_IMPORT_PREVIOUS_CATALOG') === '1') {
        importPreviousCatalog($database);
    }

    fwrite(STDOUT, "Esquema y roles de TechPOS disponibles.\n");
} catch (Throwable $exception) {
    error_log('[TechPOS inicialización] ' . $exception->getMessage());
    fwrite(STDERR, "No se pudo inicializar la base de datos de TechPOS.\n");
    exit(1);
}

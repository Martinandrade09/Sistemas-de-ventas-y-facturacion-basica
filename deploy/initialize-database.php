<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../backend/config/Database.php';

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

    $username = getenv('TECHPOS_ADMIN_USER');
    $password = getenv('TECHPOS_ADMIN_PASSWORD');
    if ($username !== false && $password !== false) {
        if (preg_match('/\A[A-Za-z0-9_.-]{3,50}\z/', $username) !== 1 ||
            strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0")) {
            throw new RuntimeException('La configuración del administrador inicial es inválida.');
        }
        $statement = $database->prepare(
            "INSERT IGNORE INTO usuarios (usuario, password_hash, id_rol)
             SELECT :usuario, :hash, id_rol FROM roles WHERE nombre = 'ADMINISTRADOR'"
        );
        $statement->execute(['usuario' => $username, 'hash' => password_hash($password, PASSWORD_BCRYPT)]);
    }

    fwrite(STDOUT, "Esquema y roles de TechPOS disponibles.\n");
} catch (Throwable $exception) {
    error_log('[TechPOS inicialización] ' . $exception->getMessage());
    fwrite(STDERR, "No se pudo inicializar la base de datos de TechPOS.\n");
    exit(1);
}

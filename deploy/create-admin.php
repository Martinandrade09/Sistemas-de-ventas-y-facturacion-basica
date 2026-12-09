<?php
declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../backend/config/Database.php';

$username = $argv[1] ?? '';
if (preg_match('/\A[A-Za-z0-9_.-]{3,50}\z/', $username) !== 1) {
    fwrite(STDERR, "Indica un usuario de 3 a 50 caracteres como argumento.\n");
    exit(1);
}

$input = fgets(STDIN);
$password = $input === false ? '' : rtrim($input, "\r\n");
if (strlen($password) < 12 || strlen($password) > 72 || str_contains($password, "\0")) {
    fwrite(STDERR, "Proporciona una contraseña de 12 a 72 bytes por la entrada estándar.\n");
    exit(1);
}

try {
    $database = Database::getConnection();
    $database->beginTransaction();
    $database->exec("INSERT IGNORE INTO roles (nombre) VALUES ('ADMINISTRADOR'), ('CAJERO')");
    $statement = $database->prepare(
        "INSERT INTO usuarios (usuario, password_hash, id_rol)
         SELECT :usuario, :hash, id_rol FROM roles WHERE nombre = 'ADMINISTRADOR'"
    );
    $statement->execute(['usuario' => $username, 'hash' => password_hash($password, PASSWORD_BCRYPT)]);
    $database->commit();
    fwrite(STDOUT, "Administrador creado.\n");
} catch (Throwable $exception) {
    if (isset($database) && $database->inTransaction()) {
        $database->rollBack();
    }
    $message = $exception instanceof PDOException && ($exception->errorInfo[1] ?? null) === 1062
        ? 'El usuario ya existe. Sus credenciales se conservaron.'
        : 'No se pudo crear el administrador. Verifica la conexión y el esquema de la base.';
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

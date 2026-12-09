<?php
declare(strict_types=1);

require_once '/opt/techpos/backend/config/Database.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
try {
    Database::getConnection()->query('SELECT 1 FROM roles LIMIT 1');
    echo '{"status":"ok"}';
} catch (Throwable $exception) {
    error_log('[TechPOS health] ' . $exception->getMessage());
    http_response_code(503);
    echo '{"status":"unavailable"}';
}

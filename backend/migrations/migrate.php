<?php
// Usage: php migrate.php

$envFile = __DIR__ . '/../.env';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
        [$key, $value] = explode('=', $line, 2);
        $_ENV[trim($key)] = trim($value);
    }
}

$host = $_ENV['DB_HOST'] ?? '127.0.0.1';
$port = $_ENV['DB_PORT'] ?? '3306';
$name = $_ENV['DB_NAME'] ?? 'ojt_tracker';
$user = $_ENV['DB_USER'] ?? 'root';
$pass = $_ENV['DB_PASS'] ?? '';

try {
    $pdo = new PDO(
        "mysql:host=$host;port=$port;charset=utf8mb4",
        $user, $pass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );

    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $pdo->exec("USE `$name`");
    echo "Database: $name\n\n";

    $files = glob(__DIR__ . '/[0-9]*.sql');
    sort($files);

    foreach ($files as $file) {
        $filename = basename($file);
        $sql      = file_get_contents($file);

        // Only run the UP section (before -- DOWN)
        if (str_contains($sql, '-- DOWN')) {
            $sql = explode('-- DOWN', $sql)[0];
        }
        // Strip comment lines
        $sql = preg_replace('/^--.*$/m', '', $sql);
        $sql = trim($sql);

        if (empty($sql)) {
            echo "  SKIP  $filename (empty)\n";
            continue;
        }

        try {
            // Split on semicolons and run each statement
            $statements = array_filter(array_map('trim', explode(';', $sql)));
            foreach ($statements as $stmt) {
                if (!empty($stmt)) $pdo->exec($stmt);
            }
            echo "  OK    $filename\n";
        } catch (PDOException $e) {
            echo "  FAIL  $filename — " . $e->getMessage() . "\n";
        }
    }

    echo "\nDone.\n";
} catch (PDOException $e) {
    echo "Connection failed: " . $e->getMessage() . "\n";
    exit(1);
}

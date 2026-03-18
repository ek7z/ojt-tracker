<?php

declare(strict_types=1);

// ── Load .env ─────────────────────────────────────────────────────────────────
$envFile = __DIR__ . '/.env';
if (file_exists($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
        [$key, $value] = explode('=', $line, 2);
        $_ENV[trim($key)] = trim($value);
    }
}

// ── Autoloader ────────────────────────────────────────────────────────────────
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/utils/Response.php';
require_once __DIR__ . '/utils/Sanitizer.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/MailService.php';
require_once __DIR__ . '/models/User.php';
require_once __DIR__ . '/models/Intern.php';
require_once __DIR__ . '/models/AttendanceLog.php';
require_once __DIR__ . '/models/ActivityLog.php';
require_once __DIR__ . '/models/Supervisor.php';
require_once __DIR__ . '/models/LeaveRequest.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/InternController.php';
require_once __DIR__ . '/controllers/AttendanceController.php';
require_once __DIR__ . '/controllers/DashboardController.php';
require_once __DIR__ . '/controllers/ReportController.php';
require_once __DIR__ . '/controllers/SupervisorController.php';
require_once __DIR__ . '/controllers/LeaveController.php';
require_once __DIR__ . '/controllers/ActivityController.php';

// ── Route ─────────────────────────────────────────────────────────────────────
require_once __DIR__ . '/routes/api.php';

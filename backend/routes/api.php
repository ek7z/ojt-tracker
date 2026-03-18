<?php

function route(string $method, string $pattern, callable $handler): void
{
    $uri   = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    $uri   = rtrim($uri, '/');
    $regex = preg_replace('/\{(\w+)\}/', '(?P<$1>[^/]+)', $pattern);
    $regex = '#^' . $regex . '$#';

    if ($_SERVER['REQUEST_METHOD'] === $method && preg_match($regex, $uri, $matches)) {
        $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
        $handler($params);
        exit;
    }
}

$db = Database::connect();

// ── Auth ──────────────────────────────────────────────────────────────────────
route('POST', '/api/v1/auth/login',           fn() => (new AuthController($db))->login());
route('POST', '/api/v1/auth/logout',          fn() => (new AuthController($db))->logout());
route('POST', '/api/v1/auth/change-password', fn() => (new AuthController($db))->changePassword());
route('GET',  '/api/v1/auth/me',              fn() => (new AuthController($db))->me());

// ── Interns ───────────────────────────────────────────────────────────────────
route('GET',    '/api/v1/interns/me',   fn() => (function () use ($db) {
    $payload = AuthMiddleware::handle();
    AuthMiddleware::requireRole($payload, 'intern');
    $stmt = $db->prepare(
        'SELECT i.id, i.first_name, i.last_name, i.school, i.course, i.required_hours
         FROM interns i WHERE i.user_id = :uid AND i.deleted_at IS NULL LIMIT 1'
    );
    $stmt->execute([':uid' => $payload->user_id]);
    $intern = $stmt->fetch();
    if (!$intern) Response::error('Intern profile not found', 404);
    Response::success(['intern' => $intern]);
})());

route('GET',    '/api/v1/interns',      fn()           => (new InternController($db))->index());
route('POST',   '/api/v1/interns',      fn()           => (new InternController($db))->store());
route('GET',    '/api/v1/interns/{id}', fn($p)         => (new InternController($db))->show($p));
route('GET',    '/api/v1/interns/{id}/supervisors', fn($p) => (function() use ($db, $p) {
    $payload = AuthMiddleware::handle();
    AuthMiddleware::requireRole($payload, 'admin');
    $model = new Supervisor($db);
    Response::success($model->getInternSupervisors((int) $p['id']));
})());
route('PUT',    '/api/v1/interns/{id}',            fn($p) => (new InternController($db))->update($p));
route('PATCH',  '/api/v1/interns/{id}/toggle',     fn($p) => (new InternController($db))->toggleActive($p));
route('DELETE', '/api/v1/interns/{id}',            fn($p) => (new InternController($db))->destroy($p));

// ── Attendance ────────────────────────────────────────────────────────────────
route('POST', '/api/v1/attendance/time-in',                fn()    => (new AttendanceController($db))->timeIn());
route('POST', '/api/v1/attendance/time-out',               fn()    => (new AttendanceController($db))->timeOut());
route('GET',  '/api/v1/attendance/logs',                   fn()    => (new AttendanceController($db))->logs());
route('GET',  '/api/v1/attendance/logs/{intern_id}',       fn($p)  => (new AttendanceController($db))->internLogs($p));
route('DELETE', '/api/v1/attendance/logs/{id}',             fn($p)  => (new AttendanceController($db))->deleteLog($p));
route('GET',    '/api/v1/attendance/breakdown/{intern_id}', fn($p)  => (new AttendanceController($db))->progressBreakdown($p));
route('PUT',  '/api/v1/attendance/logs/{id}/approve',      fn($p)  => (new AttendanceController($db))->approve($p));
route('PUT',  '/api/v1/attendance/logs/{id}/reject',       fn($p)  => (new AttendanceController($db))->reject($p));

// ── Dashboard ─────────────────────────────────────────────────────────────────
route('GET', '/api/v1/dashboard/admin',          fn()   => (new DashboardController($db))->admin());
route('GET', '/api/v1/dashboard/supervisor',     fn()   => (new DashboardController($db))->supervisor());
route('GET', '/api/v1/dashboard/intern/{id}',    fn($p) => (new DashboardController($db))->intern($p));

// ── Activity Feed ─────────────────────────────────────────────────────────────────
route('GET', '/api/v1/activity/feed', fn() => (new ActivityController($db))->feed());

// ── Reports ───────────────────────────────────────────────────────────────────
route('GET', '/api/v1/reports/export', fn() => (new ReportController($db))->export());

// ── Supervisors ───────────────────────────────────────────────────────────────
route('GET',    '/api/v1/supervisors/me',                      fn()    => (new SupervisorController($db))->me());
route('GET',    '/api/v1/supervisors',                        fn()    => (new SupervisorController($db))->index());
route('GET',    '/api/v1/supervisors/list',                   fn()    => (new SupervisorController($db))->listAll());
route('POST',   '/api/v1/supervisors',                        fn()    => (new SupervisorController($db))->store());
route('PUT',    '/api/v1/supervisors/{id}',                   fn($p)  => (new SupervisorController($db))->update($p));
route('DELETE', '/api/v1/supervisors/{id}',                   fn($p)  => (new SupervisorController($db))->destroy($p));
route('GET',    '/api/v1/supervisors/{id}/interns',           fn($p)  => (new SupervisorController($db))->assignedInterns($p));
route('POST',   '/api/v1/supervisors/{id}/interns/assign',    fn($p)  => (new SupervisorController($db))->assign($p));
route('POST',   '/api/v1/supervisors/{id}/interns/unassign',  fn($p)  => (new SupervisorController($db))->unassign($p));

// ── Leave Requests ───────────────────────────────────────────────────────────
route('GET',    '/api/v1/leave',              fn()   => (new LeaveController($db))->index());
route('GET',    '/api/v1/leave/my',           fn()   => (new LeaveController($db))->myRequests());
route('POST',   '/api/v1/leave',              fn()   => (new LeaveController($db))->store());
route('PUT',    '/api/v1/leave/{id}/approve', fn($p) => (new LeaveController($db))->review(['id' => $p['id'], 'action' => 'approve']));
route('PUT',    '/api/v1/leave/{id}/reject',  fn($p) => (new LeaveController($db))->review(['id' => $p['id'], 'action' => 'reject']));
route('DELETE', '/api/v1/leave/{id}',         fn($p) => (new LeaveController($db))->destroy($p));

// ── 404 ───────────────────────────────────────────────────────────────────────
Response::error('Endpoint not found', 404);

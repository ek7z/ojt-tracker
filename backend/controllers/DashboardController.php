<?php

class DashboardController
{
    public function __construct(private PDO $db) {}

    public function supervisor(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'supervisor');

        // Get supervisor record
        $stmt = $this->db->prepare('SELECT id FROM supervisors WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $supId = $stmt->fetchColumn();
        if (!$supId) Response::error('Supervisor profile not found', 404);

        // Assigned interns count
        $row = $this->db->prepare(
            'SELECT
                COUNT(*) AS total_interns,
                SUM(CASE WHEN u.is_active = 1 THEN 1 ELSE 0 END) AS active_interns
             FROM intern_supervisor isup
             JOIN interns i ON i.id = isup.intern_id
             JOIN users u ON u.id = i.user_id
             WHERE isup.supervisor_id = :sid AND i.deleted_at IS NULL'
        );
        $row->execute([':sid' => $supId]);
        $counts = $row->fetch();

        // Pending logs for assigned interns
        $pending = $this->db->prepare(
            'SELECT COUNT(*) FROM attendance_logs al
             JOIN intern_supervisor isup ON isup.intern_id = al.intern_id
             WHERE isup.supervisor_id = :sid AND al.status = "pending"'
        );
        $pending->execute([':sid' => $supId]);
        $pendingCount = $pending->fetchColumn();

        // Completing soon
        $soon = $this->db->prepare(
            'SELECT COUNT(*) FROM ojt_progress p
             JOIN intern_supervisor isup ON isup.intern_id = p.intern_id
             JOIN interns i ON i.id = p.intern_id
             WHERE isup.supervisor_id = :sid AND i.deleted_at IS NULL
               AND p.completion_pct >= 90 AND p.completion_pct < 100'
        );
        $soon->execute([':sid' => $supId]);
        $soonCount = $soon->fetchColumn();

        // Completion distribution
        $dist = $this->db->prepare(
            'SELECT
                SUM(CASE WHEN p.completion_pct >= 100 THEN 1 ELSE 0 END) AS completed,
                SUM(CASE WHEN p.completion_pct > 0 AND p.completion_pct < 100 THEN 1 ELSE 0 END) AS in_progress,
                SUM(CASE WHEN p.completion_pct = 0 THEN 1 ELSE 0 END) AS not_started
             FROM ojt_progress p
             JOIN intern_supervisor isup ON isup.intern_id = p.intern_id
             JOIN interns i ON i.id = p.intern_id
             WHERE isup.supervisor_id = :sid AND i.deleted_at IS NULL'
        );
        $dist->execute([':sid' => $supId]);
        $distRow = $dist->fetch();

        // Recent logs for assigned interns
        $logs = $this->db->prepare(
            'SELECT al.id, al.log_date, al.time_in, al.time_out, al.hours, al.status,
                    CONCAT(i.first_name, " ", i.last_name) AS intern_name
             FROM attendance_logs al
             JOIN interns i ON i.id = al.intern_id
             JOIN intern_supervisor isup ON isup.intern_id = al.intern_id
             WHERE isup.supervisor_id = :sid
             ORDER BY al.created_at DESC LIMIT 7'
        );
        $logs->execute([':sid' => $supId]);

        Response::success([
            'total_interns'           => (int) $counts['total_interns'],
            'active_interns'          => (int) $counts['active_interns'],
            'pending_logs'            => (int) $pendingCount,
            'completing_soon'         => (int) $soonCount,
            'completion_distribution' => [
                'completed'   => (int) $distRow['completed'],
                'in_progress' => (int) $distRow['in_progress'],
                'not_started' => (int) $distRow['not_started'],
            ],
            'recent_logs' => $logs->fetchAll(),
        ]);
    }

    public function admin(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        // Total & active interns
        $row = $this->db->query(
            'SELECT
                COUNT(*) AS total_interns,
                SUM(CASE WHEN u.is_active = 1 THEN 1 ELSE 0 END) AS active_interns
             FROM interns i
             JOIN users u ON u.id = i.user_id
             WHERE i.deleted_at IS NULL'
        )->fetch();

        // Pending logs
        $pending = $this->db->query(
            'SELECT COUNT(*) AS cnt FROM attendance_logs WHERE status = "pending"'
        )->fetchColumn();

        // Completing soon — interns with < 10% remaining
        $completingSoon = $this->db->query(
            'SELECT COUNT(*) AS cnt FROM ojt_progress p
             JOIN interns i ON i.id = p.intern_id
             WHERE i.deleted_at IS NULL
               AND p.completion_pct >= 90
               AND p.completion_pct < 100'
        )->fetchColumn();

        // Completion distribution
        $dist = $this->db->query(
            'SELECT
                SUM(CASE WHEN p.completion_pct >= 100 THEN 1 ELSE 0 END) AS completed,
                SUM(CASE WHEN p.completion_pct > 0 AND p.completion_pct < 100 THEN 1 ELSE 0 END) AS in_progress,
                SUM(CASE WHEN p.completion_pct = 0 THEN 1 ELSE 0 END) AS not_started
             FROM ojt_progress p
             JOIN interns i ON i.id = p.intern_id
             WHERE i.deleted_at IS NULL'
        )->fetch();

        // Recent logs — last 7
        $stmt = $this->db->query(
            'SELECT
                al.id, al.log_date, al.time_in, al.time_out,
                al.hours, al.status,
                CONCAT(i.first_name, " ", i.last_name) AS intern_name
             FROM attendance_logs al
             JOIN interns i ON i.id = al.intern_id
             ORDER BY al.created_at DESC
             LIMIT 7'
        );
        $recentLogs = $stmt->fetchAll();

        Response::success([
            'total_interns'           => (int) $row['total_interns'],
            'active_interns'          => (int) $row['active_interns'],
            'pending_logs'            => (int) $pending,
            'completing_soon'         => (int) $completingSoon,
            'completion_distribution' => [
                'completed'   => (int) $dist['completed'],
                'in_progress' => (int) $dist['in_progress'],
                'not_started' => (int) $dist['not_started'],
            ],
            'recent_logs' => $recentLogs,
        ]);
    }

    public function intern(array $params): never
    {
        $payload  = AuthMiddleware::handle();
        $internId = (int) ($params['id'] ?? 0);

        // Interns can only view their own dashboard
        if ($payload->role === 'intern') {
            $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
            $stmt->execute([':uid' => $payload->user_id]);
            $own = $stmt->fetchColumn();
            if ((int) $own !== $internId) Response::error('Forbidden', 403);
        } else {
            AuthMiddleware::requireRole($payload, 'admin', 'supervisor');
        }

        // Intern profile
        $stmt = $this->db->prepare(
            'SELECT i.id, i.first_name, i.last_name, i.school, i.course,
                    i.required_hours, i.start_date, i.end_date
             FROM interns i WHERE i.id = :id AND i.deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([':id' => $internId]);
        $intern = $stmt->fetch();
        if (!$intern) Response::error('Intern not found', 404);

        // Progress
        $stmt = $this->db->prepare(
            'SELECT hours_rendered, remaining_hours, completion_pct
             FROM ojt_progress WHERE intern_id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $internId]);
        $progress = $stmt->fetch();

        // Today log
        $stmt = $this->db->prepare(
            'SELECT id, status, time_in, time_out, hours
             FROM attendance_logs
             WHERE intern_id = :id AND log_date = CURDATE() LIMIT 1'
        );
        $stmt->execute([':id' => $internId]);
        $todayLog = $stmt->fetch() ?: null;

        // Recent logs — last 5
        $stmt = $this->db->prepare(
            'SELECT id, log_date, time_in, time_out, hours, status, remarks
             FROM attendance_logs
             WHERE intern_id = :id
             ORDER BY log_date DESC LIMIT 5'
        );
        $stmt->execute([':id' => $internId]);
        $recentLogs = $stmt->fetchAll();

        Response::success([
            'intern'      => $intern,
            'progress'    => $progress,
            'today_log'   => $todayLog,
            'recent_logs' => $recentLogs,
        ]);
    }
}

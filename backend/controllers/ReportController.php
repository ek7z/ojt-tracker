<?php

class ReportController
{
    public function __construct(private PDO $db) {}

    public function export(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $from     = Sanitizer::string($_GET['from']      ?? '');
        $to       = Sanitizer::string($_GET['to']        ?? '');
        $internId = (int) ($_GET['intern_id'] ?? 0) ?: null;

        $where  = ['1=1'];
        $params = [];

        if ($from) { $where[] = 'al.log_date >= :from'; $params[':from'] = $from; }
        if ($to)   { $where[] = 'al.log_date <= :to';   $params[':to']   = $to;   }
        if ($internId) { $where[] = 'al.intern_id = :intern_id'; $params[':intern_id'] = $internId; }

        $sql  = implode(' AND ', $where);
        $stmt = $this->db->prepare(
            "SELECT CONCAT(i.first_name, ' ', i.last_name) AS intern_name,
                    u.email, i.school, i.course, i.required_hours,
                    al.log_date, al.time_in, al.time_out, al.hours, al.status, al.remarks,
                    p.hours_rendered, p.completion_pct
             FROM attendance_logs al
             JOIN interns i ON i.id = al.intern_id
             JOIN users u ON u.id = i.user_id
             LEFT JOIN ojt_progress p ON p.intern_id = i.id
             WHERE $sql
             ORDER BY al.log_date DESC"
        );
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $filename = 'ojt_report_' . date('Ymd') . '.csv';
        header('Content-Type: text/csv');
        header("Content-Disposition: attachment; filename=\"$filename\"");
        header('Pragma: no-cache');

        $out = fopen('php://output', 'w');
        fputcsv($out, ['Intern Name', 'Email', 'School', 'Course', 'Required Hours',
                       'Date', 'Time In', 'Time Out', 'Hours', 'Status', 'Remarks',
                       'Total Hours Rendered', 'Completion %']);

        foreach ($rows as $row) {
            fputcsv($out, [
                $row['intern_name'], $row['email'], $row['school'], $row['course'],
                $row['required_hours'], $row['log_date'], $row['time_in'], $row['time_out'],
                $row['hours'], $row['status'], $row['remarks'],
                $row['hours_rendered'], $row['completion_pct'],
            ]);
        }
        fclose($out);
        exit;
    }
}

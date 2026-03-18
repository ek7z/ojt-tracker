<?php

class AttendanceLog
{
    public function __construct(private PDO $db) {}

    public function findAll(array $filters = []): array
    {
        $where  = ['1=1'];
        $params = [];

        if (!empty($filters['intern_id'])) {
            $where[]              = 'al.intern_id = :intern_id';
            $params[':intern_id'] = $filters['intern_id'];
        }
        if (!empty($filters['status'])) {
            $where[]           = 'al.status = :status';
            $params[':status'] = $filters['status'];
        }
        if (!empty($filters['search'])) {
            $where[]           = "(i.first_name LIKE :search OR i.last_name LIKE :search)";
            $params[':search'] = '%' . $filters['search'] . '%';
        }
        if (!empty($filters['from'])) {
            $where[]         = 'al.log_date >= :from';
            $params[':from'] = $filters['from'];
        }
        if (!empty($filters['to'])) {
            $where[]       = 'al.log_date <= :to';
            $params[':to'] = $filters['to'];
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(100, (int) ($filters['per_page'] ?? 20));
        $offset  = ($page - 1) * $perPage;
        $sql     = implode(' AND ', $where);

        $total = $this->db->prepare(
            "SELECT COUNT(*) FROM attendance_logs al WHERE $sql"
        );
        $total->execute($params);
        $totalCount = (int) $total->fetchColumn();

        $stmt = $this->db->prepare(
            "SELECT al.id, al.log_date, al.time_in, al.time_out, al.hours,
                    al.status, al.remarks, al.approved_at,
                    CONCAT(i.first_name, ' ', i.last_name) AS intern_name,
                    i.id AS intern_id,
                    p.hours_rendered
             FROM attendance_logs al
             JOIN interns i ON i.id = al.intern_id
             LEFT JOIN ojt_progress p ON p.intern_id = i.id
             WHERE $sql
             ORDER BY al.log_date DESC, al.created_at DESC
             LIMIT :limit OFFSET :offset"
        );
        $stmt->bindValue(':limit',  $perPage, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset,  PDO::PARAM_INT);
        foreach ($params as $k => $v) $stmt->bindValue($k, $v);
        $stmt->execute();

        return [
            'data' => $stmt->fetchAll(),
            'meta' => [
                'total'     => $totalCount,
                'page'      => $page,
                'per_page'  => $perPage,
                'last_page' => (int) ceil($totalCount / $perPage),
            ],
        ];
    }

    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT al.*, CONCAT(i.first_name, " ", i.last_name) AS intern_name
             FROM attendance_logs al
             JOIN interns i ON i.id = al.intern_id
             WHERE al.id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        return $stmt->fetch() ?: null;
    }

    public function timeIn(int $internId, string $date, string $timeIn): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO attendance_logs (intern_id, log_date, time_in)
             VALUES (:intern_id, :log_date, :time_in)'
        );
        $stmt->execute([
            ':intern_id' => $internId,
            ':log_date'  => $date,
            ':time_in'   => $date . ' ' . $timeIn . ':00',
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function timeOut(int $logId, string $timeOut, float $hours): void
    {
        $stmt = $this->db->prepare(
            'UPDATE attendance_logs SET time_out = :time_out, hours = :hours WHERE id = :id'
        );
        $stmt->execute([':time_out' => $timeOut, ':hours' => $hours, ':id' => $logId]);
    }

    public function approve(int $id, int $approvedBy, ?string $remarks): void
    {
        $stmt = $this->db->prepare(
            'UPDATE attendance_logs
             SET status = "approved", approved_by = :by, approved_at = NOW(), remarks = :remarks
             WHERE id = :id'
        );
        $stmt->execute([':by' => $approvedBy, ':remarks' => $remarks, ':id' => $id]);
    }

    public function reject(int $id, int $approvedBy, string $remarks): void
    {
        $stmt = $this->db->prepare(
            'UPDATE attendance_logs
             SET status = "rejected", approved_by = :by, approved_at = NOW(), remarks = :remarks
             WHERE id = :id'
        );
        $stmt->execute([':by' => $approvedBy, ':remarks' => $remarks, ':id' => $id]);
    }

    public function deletePending(int $id, int $internId): bool
    {
        $stmt = $this->db->prepare(
            'DELETE FROM attendance_logs WHERE id = :id AND intern_id = :intern_id AND status = "pending"'
        );
        $stmt->execute([':id' => $id, ':intern_id' => $internId]);
        return $stmt->rowCount() > 0;
    }

    public function weeklyBreakdown(int $internId): array
    {
        $stmt = $this->db->prepare(
            'SELECT YEAR(log_date) AS yr, WEEK(log_date, 1) AS wk,
                    MIN(log_date) AS week_start,
                    SUM(CASE WHEN status = "approved" THEN hours ELSE 0 END) AS hours
             FROM attendance_logs
             WHERE intern_id = :id AND status = "approved"
             GROUP BY yr, wk
             ORDER BY yr DESC, wk DESC
             LIMIT 12'
        );
        $stmt->execute([':id' => $internId]);
        return $stmt->fetchAll();
    }

    public function monthlyBreakdown(int $internId): array
    {
        $stmt = $this->db->prepare(
            'SELECT YEAR(log_date) AS yr, MONTH(log_date) AS mo,
                    DATE_FORMAT(log_date, "%b %Y") AS label,
                    SUM(CASE WHEN status = "approved" THEN hours ELSE 0 END) AS hours
             FROM attendance_logs
             WHERE intern_id = :id AND status = "approved"
             GROUP BY yr, mo
             ORDER BY yr DESC, mo DESC
             LIMIT 6'
        );
        $stmt->execute([':id' => $internId]);
        return $stmt->fetchAll();
    }
}

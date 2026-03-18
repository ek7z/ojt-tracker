<?php

class LeaveRequest
{
    public function __construct(private PDO $db) {}

    public function findAll(array $filters = []): array
    {
        $where  = ['1=1'];
        $params = [];

        if (!empty($filters['intern_id'])) {
            $where[]              = 'lr.intern_id = :intern_id';
            $params[':intern_id'] = $filters['intern_id'];
        }
        if (!empty($filters['status'])) {
            $where[]           = 'lr.status = :status';
            $params[':status'] = $filters['status'];
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(100, (int) ($filters['per_page'] ?? 20));
        $offset  = ($page - 1) * $perPage;
        $sql     = implode(' AND ', $where);

        $total = $this->db->prepare("SELECT COUNT(*) FROM leave_requests lr WHERE $sql");
        $total->execute($params);
        $totalCount = (int) $total->fetchColumn();

        $stmt = $this->db->prepare(
            "SELECT lr.*, CONCAT(i.first_name, ' ', i.last_name) AS intern_name
             FROM leave_requests lr
             JOIN interns i ON i.id = lr.intern_id
             WHERE $sql
             ORDER BY lr.created_at DESC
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
            "SELECT lr.*, CONCAT(i.first_name, ' ', i.last_name) AS intern_name
             FROM leave_requests lr
             JOIN interns i ON i.id = lr.intern_id
             WHERE lr.id = :id LIMIT 1"
        );
        $stmt->execute([':id' => $id]);
        return $stmt->fetch() ?: null;
    }

    public function create(int $internId, string $date, string $reason): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO leave_requests (intern_id, request_date, reason)
             VALUES (:intern_id, :date, :reason)'
        );
        $stmt->execute([':intern_id' => $internId, ':date' => $date, ':reason' => $reason]);
        return (int) $this->db->lastInsertId();
    }

    public function review(int $id, int $reviewedBy, string $status, ?string $remarks): void
    {
        $stmt = $this->db->prepare(
            'UPDATE leave_requests
             SET status = :status, remarks = :remarks, reviewed_by = :by, reviewed_at = NOW()
             WHERE id = :id'
        );
        $stmt->execute([':status' => $status, ':remarks' => $remarks, ':by' => $reviewedBy, ':id' => $id]);
    }

    public function delete(int $id, int $internId): bool
    {
        $stmt = $this->db->prepare(
            'DELETE FROM leave_requests WHERE id = :id AND intern_id = :intern_id AND status = "pending"'
        );
        $stmt->execute([':id' => $id, ':intern_id' => $internId]);
        return $stmt->rowCount() > 0;
    }
}

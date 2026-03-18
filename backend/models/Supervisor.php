<?php

class Supervisor
{
    public function __construct(private PDO $db) {}

    public function findAll(array $filters = []): array
    {
        $where  = ['u.deleted_at IS NULL'];
        $params = [];

        if (!empty($filters['search'])) {
            $where[]           = '(s.first_name LIKE :search OR s.last_name LIKE :search OR u.email LIKE :search)';
            $params[':search'] = '%' . $filters['search'] . '%';
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(100, (int) ($filters['per_page'] ?? 20));
        $offset  = ($page - 1) * $perPage;
        $sql     = implode(' AND ', $where);

        $total = $this->db->prepare(
            "SELECT COUNT(*) FROM supervisors s JOIN users u ON u.id = s.user_id WHERE $sql"
        );
        $total->execute($params);
        $totalCount = (int) $total->fetchColumn();

        $stmt = $this->db->prepare(
            "SELECT s.id, s.first_name, s.last_name, s.department,
                    u.email, u.is_active, u.id AS user_id
             FROM supervisors s
             JOIN users u ON u.id = s.user_id
             WHERE $sql
             ORDER BY s.first_name ASC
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
            'SELECT s.id, s.first_name, s.last_name, s.department,
                    u.email, u.is_active, u.id AS user_id
             FROM supervisors s
             JOIN users u ON u.id = s.user_id
             WHERE s.id = :id AND u.deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        return $stmt->fetch() ?: null;
    }

    public function findByUserId(int $userId): ?array
    {
        $stmt = $this->db->prepare('SELECT id FROM supervisors WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $userId]);
        return $stmt->fetch() ?: null;
    }

    public function create(int $userId, array $data): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO supervisors (user_id, first_name, last_name, department)
             VALUES (:user_id, :first_name, :last_name, :department)'
        );
        $stmt->execute([
            ':user_id'    => $userId,
            ':first_name' => $data['first_name'],
            ':last_name'  => $data['last_name'],
            ':department' => $data['department'],
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $data): void
    {
        $stmt = $this->db->prepare(
            'UPDATE supervisors SET first_name=:first_name, last_name=:last_name, department=:department
             WHERE id=:id'
        );
        $stmt->execute([
            ':id'         => $id,
            ':first_name' => $data['first_name'],
            ':last_name'  => $data['last_name'],
            ':department' => $data['department'],
        ]);
    }

    public function delete(int $id): void
    {
        // Soft delete the user — cascades to supervisor via FK
        $stmt = $this->db->prepare(
            'UPDATE users u JOIN supervisors s ON s.user_id = u.id
             SET u.deleted_at = NOW() WHERE s.id = :id'
        );
        $stmt->execute([':id' => $id]);
    }

    public function getAssignedInterns(int $supervisorId): array
    {
        $stmt = $this->db->prepare(
            'SELECT i.id, i.first_name, i.last_name, i.school, i.course,
                    i.required_hours, u.email, u.is_active,
                    p.hours_rendered, p.remaining_hours, p.completion_pct
             FROM intern_supervisor isu
             JOIN interns i ON i.id = isu.intern_id
             JOIN users u ON u.id = i.user_id
             LEFT JOIN ojt_progress p ON p.intern_id = i.id
             WHERE isu.supervisor_id = :sid AND i.deleted_at IS NULL
             ORDER BY i.first_name ASC'
        );
        $stmt->execute([':sid' => $supervisorId]);
        return $stmt->fetchAll();
    }

    public function assignIntern(int $supervisorId, int $internId): void
    {
        $stmt = $this->db->prepare(
            'INSERT IGNORE INTO intern_supervisor (intern_id, supervisor_id) VALUES (:intern_id, :supervisor_id)'
        );
        $stmt->execute([':intern_id' => $internId, ':supervisor_id' => $supervisorId]);
    }

    public function unassignIntern(int $supervisorId, int $internId): void
    {
        $stmt = $this->db->prepare(
            'DELETE FROM intern_supervisor WHERE intern_id = :intern_id AND supervisor_id = :supervisor_id'
        );
        $stmt->execute([':intern_id' => $internId, ':supervisor_id' => $supervisorId]);
    }

    public function getInternSupervisors(int $internId): array
    {
        $stmt = $this->db->prepare(
            'SELECT s.id, s.first_name, s.last_name, s.department
             FROM intern_supervisor isu
             JOIN supervisors s ON s.id = isu.supervisor_id
             JOIN users u ON u.id = s.user_id
             WHERE isu.intern_id = :iid AND u.deleted_at IS NULL'
        );
        $stmt->execute([':iid' => $internId]);
        return $stmt->fetchAll();
    }
}

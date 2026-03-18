<?php

class Intern
{
    public function __construct(private PDO $db) {}

    public function findAll(array $filters = []): array
    {
        $where  = ['i.deleted_at IS NULL'];
        $params = [];

        if (!empty($filters['search'])) {
            $where[]           = "(i.first_name LIKE :search OR i.last_name LIKE :search OR u.email LIKE :search)";
            $params[':search'] = '%' . $filters['search'] . '%';
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = min(100, (int) ($filters['per_page'] ?? 20));
        $offset  = ($page - 1) * $perPage;
        $sql     = implode(' AND ', $where);

        $total = $this->db->prepare(
            "SELECT COUNT(*) FROM interns i JOIN users u ON u.id = i.user_id WHERE $sql"
        );
        $total->execute($params);
        $totalCount = (int) $total->fetchColumn();

        $stmt = $this->db->prepare(
            "SELECT i.id, i.first_name, i.last_name, i.school, i.course,
                    i.required_hours, i.start_date, i.end_date,
                    u.email, u.is_active,
                    p.hours_rendered, p.remaining_hours, p.completion_pct
             FROM interns i
             JOIN users u ON u.id = i.user_id
             LEFT JOIN ojt_progress p ON p.intern_id = i.id
             WHERE $sql
             ORDER BY i.created_at DESC
             LIMIT :limit OFFSET :offset"
        );
        $stmt->bindValue(':limit',  $perPage, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset,  PDO::PARAM_INT);
        foreach ($params as $k => $v) $stmt->bindValue($k, $v);
        $stmt->execute();

        return [
            'data' => $stmt->fetchAll(),
            'meta' => [
                'total'    => $totalCount,
                'page'     => $page,
                'per_page' => $perPage,
                'last_page'=> (int) ceil($totalCount / $perPage),
            ],
        ];
    }

    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT i.id, i.first_name, i.last_name, i.school, i.course,
                    i.required_hours, i.start_date, i.end_date,
                    u.email, u.is_active,
                    p.hours_rendered, p.remaining_hours, p.completion_pct
             FROM interns i
             JOIN users u ON u.id = i.user_id
             LEFT JOIN ojt_progress p ON p.intern_id = i.id
             WHERE i.id = :id AND i.deleted_at IS NULL LIMIT 1'
        );
        $stmt->execute([':id' => $id]);
        return $stmt->fetch() ?: null;
    }

    public function create(int $userId, array $data): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO interns (user_id, first_name, last_name, school, course, required_hours, start_date, end_date)
             VALUES (:user_id, :first_name, :last_name, :school, :course, :required_hours, :start_date, :end_date)'
        );
        $stmt->execute([
            ':user_id'        => $userId,
            ':first_name'     => $data['first_name'],
            ':last_name'      => $data['last_name'],
            ':school'         => $data['school'],
            ':course'         => $data['course'],
            ':required_hours' => $data['required_hours'],
            ':start_date'     => $data['start_date'],
            ':end_date'       => $data['end_date'],
        ]);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $data): void
    {
        $stmt = $this->db->prepare(
            'UPDATE interns SET first_name=:first_name, last_name=:last_name, school=:school,
             course=:course, required_hours=:required_hours, start_date=:start_date, end_date=:end_date
             WHERE id=:id AND deleted_at IS NULL'
        );
        $stmt->execute([
            ':id'             => $id,
            ':first_name'     => $data['first_name'],
            ':last_name'      => $data['last_name'],
            ':school'         => $data['school'],
            ':course'         => $data['course'],
            ':required_hours' => $data['required_hours'],
            ':start_date'     => $data['start_date'],
            ':end_date'       => $data['end_date'],
        ]);
    }

    public function delete(int $id): void
    {
        $stmt = $this->db->prepare(
            'UPDATE interns SET deleted_at = NOW() WHERE id = :id'
        );
        $stmt->execute([':id' => $id]);
    }
}

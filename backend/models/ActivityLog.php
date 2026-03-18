<?php

class ActivityLog
{
    public function __construct(private PDO $db) {}

    public function log(int $userId, string $action, ?string $description = null): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO activity_logs (user_id, action, description) VALUES (:user_id, :action, :description)'
        );
        $stmt->execute([':user_id' => $userId, ':action' => $action, ':description' => $description]);
    }

    public function getRecent(int $limit = 20, ?string $role = null): array
    {
        $where = $role ? "AND u.role = :role" : "";
        $stmt  = $this->db->prepare(
            "SELECT al.id, al.action, al.description, al.created_at,
                    u.email, u.role,
                    COALESCE(CONCAT(i.first_name, ' ', i.last_name), s.first_name) AS display_name
             FROM activity_logs al
             JOIN users u ON u.id = al.user_id
             LEFT JOIN interns i ON i.user_id = u.id
             LEFT JOIN supervisors s ON s.user_id = u.id
             WHERE 1=1 $where
             ORDER BY al.created_at DESC
             LIMIT :limit"
        );
        if ($role) $stmt->bindValue(':role', $role);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll();
    }
}

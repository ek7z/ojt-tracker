<?php

class ActivityController
{
    public function __construct(private PDO $db) {}

    public function feed(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $limit = min(50, (int) ($_GET['limit'] ?? 20));
        $model = new ActivityLog($this->db);

        Response::success($model->getRecent($limit));
    }
}

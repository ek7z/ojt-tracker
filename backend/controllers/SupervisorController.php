<?php

class SupervisorController
{
    public function __construct(private PDO $db) {}

    public function index(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $filters = [
            'search'   => Sanitizer::string($_GET['search']   ?? ''),
            'page'     => (int) ($_GET['page']     ?? 1),
            'per_page' => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new Supervisor($this->db);
        $result = $model->findAll($filters);

        http_response_code(200);
        header('Content-Type: application/json');
        echo json_encode(['success' => true, 'data' => $result['data'], 'meta' => $result['meta']]);
        exit;
    }

    public function store(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())
            ->required($body, ['first_name', 'last_name', 'email', 'password', 'department'])
            ->email($body, 'email');

        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $data = Sanitizer::array($body, ['first_name', 'last_name', 'email', 'department']);

        $this->db->beginTransaction();
        try {
            $userModel = new User($this->db);
            if ($userModel->findByEmail($data['email'])) {
                Response::error('Email already in use.', 422, ['email' => 'Email already in use.']);
            }

            $hash   = password_hash($body['password'], PASSWORD_BCRYPT, ['cost' => 12]);
            $userId = $userModel->create($data['email'], $hash, 'supervisor');

            $model = new Supervisor($this->db);
            $id    = $model->create($userId, $data);

            $this->db->commit();
            Response::success($model->find($id), 'Supervisor created', 201);
        } catch (\Throwable $e) {
            $this->db->rollBack();
            error_log($e->getMessage());
            Response::error('Failed to create supervisor.', 500);
        }
    }

    public function update(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $id   = (int) ($params['id'] ?? 0);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())->required($body, ['first_name', 'last_name', 'department']);
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $model = new Supervisor($this->db);
        if (!$model->find($id)) Response::error('Supervisor not found.', 404);

        $data = Sanitizer::array($body, ['first_name', 'last_name', 'department']);
        $model->update($id, $data);

        Response::success($model->find($id), 'Supervisor updated');
    }

    public function destroy(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $id    = (int) ($params['id'] ?? 0);
        $model = new Supervisor($this->db);

        if (!$model->find($id)) Response::error('Supervisor not found.', 404);

        $model->delete($id);
        Response::success(null, 'Supervisor deleted');
    }

    public function assignedInterns(array $params): never
    {
        $payload      = AuthMiddleware::handle();
        $supervisorId = (int) ($params['id'] ?? 0);

        // Supervisor can only see their own assigned interns
        if ($payload->role === 'supervisor') {
            $model = new Supervisor($this->db);
            $sup   = $model->findByUserId((int) $payload->user_id);
            if (!$sup || (int) $sup['id'] !== $supervisorId) Response::error('Forbidden', 403);
        } else {
            AuthMiddleware::requireRole($payload, 'admin', 'supervisor');
        }

        $model   = new Supervisor($this->db);
        $interns = $model->getAssignedInterns($supervisorId);
        Response::success($interns);
    }

    public function assign(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $supervisorId = (int) ($params['id'] ?? 0);
        $body         = json_decode(file_get_contents('php://input'), true) ?? [];
        $internId     = (int) ($body['intern_id'] ?? 0);

        if (!$supervisorId || !$internId) Response::error('Invalid IDs.', 422);

        $model = new Supervisor($this->db);
        if (!$model->find($supervisorId)) Response::error('Supervisor not found.', 404);

        $model->assignIntern($supervisorId, $internId);
        Response::success(null, 'Intern assigned');
    }

    public function unassign(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $supervisorId = (int) ($params['id'] ?? 0);
        $body         = json_decode(file_get_contents('php://input'), true) ?? [];
        $internId     = (int) ($body['intern_id'] ?? 0);

        if (!$supervisorId || !$internId) Response::error('Invalid IDs.', 422);

        $model = new Supervisor($this->db);
        $model->unassignIntern($supervisorId, $internId);
        Response::success(null, 'Intern unassigned');
    }

    public function me(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'supervisor');

        $model = new Supervisor($this->db);
        $sup   = $model->findByUserId((int) $payload->user_id);
        if (!$sup) Response::error('Supervisor profile not found.', 404);

        Response::success($sup);
    }

    public function listAll(): never
    {
        // Returns all supervisors as a simple list for dropdowns
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $stmt = $this->db->prepare(
            'SELECT s.id, s.first_name, s.last_name, s.department
             FROM supervisors s JOIN users u ON u.id = s.user_id
             WHERE u.deleted_at IS NULL ORDER BY s.first_name ASC'
        );
        $stmt->execute();
        Response::success($stmt->fetchAll());
    }
}

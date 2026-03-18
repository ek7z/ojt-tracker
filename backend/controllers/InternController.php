<?php

class InternController
{
    public function __construct(private PDO $db) {}

    public function index(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $filters = [
            'search'   => Sanitizer::string($_GET['search']   ?? ''),
            'page'     => (int) ($_GET['page']     ?? 1),
            'per_page' => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new Intern($this->db);
        $result = $model->findAll($filters);

        http_response_code(200);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => true,
            'data'    => $result['data'],
            'meta'    => $result['meta'],
        ]);
        exit;
    }

    public function show(array $params): never
    {
        $payload = AuthMiddleware::handle();
        $id      = (int) ($params['id'] ?? 0);
        $model   = new Intern($this->db);
        $intern  = $model->find($id);

        if (!$intern) Response::error('Intern not found', 404);

        Response::success($intern);
    }

    public function store(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())
            ->required($body, ['first_name', 'last_name', 'email', 'password', 'school', 'course', 'required_hours'])
            ->email($body, 'email');

        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $data = Sanitizer::array($body, ['first_name', 'last_name', 'email', 'school', 'course', 'required_hours']);
        $data['start_date'] = $body['start_date'] ?? null;
        $data['end_date']   = $body['end_date']   ?? null;

        $this->db->beginTransaction();
        try {
            $userModel = new User($this->db);
            $existing  = $userModel->findByEmail($data['email']);
            if ($existing) Response::error('Email already in use.', 422, ['email' => 'Email already in use.']);

            $hash   = password_hash($body['password'], PASSWORD_BCRYPT, ['cost' => 12]);
            $userId = $userModel->create($data['email'], $hash, 'intern');

            $internModel = new Intern($this->db);
            $internId    = $internModel->create($userId, $data);

            // Create progress record
            $stmt = $this->db->prepare(
                'INSERT INTO ojt_progress (intern_id, hours_rendered, remaining_hours, completion_pct)
                 VALUES (:id, 0, :required, 0)'
            );
            $stmt->execute([':id' => $internId, ':required' => $data['required_hours']]);

            $this->db->commit();
            Response::success($internModel->find($internId), 'Intern created', 201);
        } catch (\Throwable $e) {
            $this->db->rollBack();
            error_log($e->getMessage());
            Response::error('Failed to create intern.', 500);
        }
    }

    public function update(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $id   = (int) ($params['id'] ?? 0);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())
            ->required($body, ['first_name', 'last_name', 'school', 'course', 'required_hours']);

        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $data  = Sanitizer::array($body, ['first_name', 'last_name', 'school', 'course', 'required_hours']);
        $data['start_date'] = $body['start_date'] ?? null;
        $data['end_date']   = $body['end_date']   ?? null;
        $model = new Intern($this->db);

        if (!$model->find($id)) Response::error('Intern not found', 404);

        $model->update($id, $data);

        // Recalculate remaining hours
        $stmt = $this->db->prepare(
            'UPDATE ojt_progress
             SET remaining_hours = :req - hours_rendered,
                 completion_pct  = LEAST((hours_rendered / :req2) * 100, 100)
             WHERE intern_id = :id'
        );
        $stmt->execute([':req' => $data['required_hours'], ':req2' => $data['required_hours'], ':id' => $id]);

        Response::success($model->find($id), 'Intern updated');
    }

    public function destroy(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $id    = (int) ($params['id'] ?? 0);
        $model = new Intern($this->db);

        if (!$model->find($id)) Response::error('Intern not found', 404);

        $model->delete($id);
        Response::success(null, 'Intern deleted');
    }

    public function toggleActive(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin');

        $id     = (int) ($params['id'] ?? 0);
        $model  = new Intern($this->db);
        $intern = $model->find($id);

        if (!$intern) Response::error('Intern not found', 404);

        $stmt = $this->db->prepare('SELECT user_id FROM interns WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $userId   = (int) $stmt->fetchColumn();
        $newState = !(bool) $intern['is_active'];

        (new User($this->db))->setActive($userId, $newState);

        Response::success($model->find($id), $newState ? 'Intern activated.' : 'Intern deactivated.');
    }
}

<?php

class LeaveController
{
    public function __construct(private PDO $db) {}

    public function index(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $filters = [
            'intern_id' => (int) ($_GET['intern_id'] ?? 0) ?: null,
            'status'    => Sanitizer::string($_GET['status'] ?? ''),
            'page'      => (int) ($_GET['page']     ?? 1),
            'per_page'  => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new LeaveRequest($this->db);
        $result = $model->findAll(array_filter($filters));
        Response::success($result['data'], null, 200, $result['meta']);
    }

    public function myRequests(): never
    {
        $payload  = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $internId = (int) $stmt->fetchColumn();
        if (!$internId) Response::error('Intern profile not found.', 404);

        $filters = [
            'intern_id' => $internId,
            'status'    => Sanitizer::string($_GET['status'] ?? ''),
            'page'      => (int) ($_GET['page'] ?? 1),
            'per_page'  => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new LeaveRequest($this->db);
        $result = $model->findAll(array_filter($filters));
        Response::success($result['data'], null, 200, $result['meta']);
    }

    public function store(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())->required($body, ['request_date', 'reason'])->date($body, 'request_date');
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $internId = (int) $stmt->fetchColumn();
        if (!$internId) Response::error('Intern profile not found.', 404);

        $model = new LeaveRequest($this->db);
        $id    = $model->create($internId, $body['request_date'], Sanitizer::string($body['reason']));

        Response::success($model->find($id), 'Leave request submitted.', 201);
    }

    public function review(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $id     = (int) ($params['id'] ?? 0);
        $action = $params['action'] ?? '';
        if (!in_array($action, ['approve', 'reject'])) Response::error('Invalid action.', 400);

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        if ($action === 'reject') {
            $validator = (new Validator())->required($body, ['remarks']);
            if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());
        }

        $model   = new LeaveRequest($this->db);
        $request = $model->find($id);
        if (!$request) Response::error('Leave request not found.', 404);
        if ($request['status'] !== 'pending') Response::error('Request already reviewed.', 422);

        $status  = $action === 'approve' ? 'approved' : 'rejected';
        $remarks = Sanitizer::string($body['remarks'] ?? '');
        $model->review($id, $payload->user_id, $status, $remarks ?: null);

        Response::success($model->find($id), "Leave request {$status}.");
    }

    public function destroy(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $id = (int) ($params['id'] ?? 0);

        $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $internId = (int) $stmt->fetchColumn();

        $model   = new LeaveRequest($this->db);
        $deleted = $model->delete($id, $internId);
        if (!$deleted) Response::error('Request not found or already reviewed.', 404);

        Response::success(null, 'Leave request cancelled.');
    }
}

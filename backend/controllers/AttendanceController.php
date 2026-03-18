<?php

class AttendanceController
{
    public function __construct(private PDO $db) {}

    public function logs(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $filters = [
            'intern_id' => (int) ($_GET['intern_id'] ?? 0) ?: null,
            'status'    => Sanitizer::string($_GET['status'] ?? ''),
            'search'    => Sanitizer::string($_GET['search'] ?? ''),
            'from'      => Sanitizer::string($_GET['from']   ?? ''),
            'to'        => Sanitizer::string($_GET['to']     ?? ''),
            'page'      => (int) ($_GET['page']     ?? 1),
            'per_page'  => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new AttendanceLog($this->db);
        $result = $model->findAll(array_filter($filters));

        http_response_code(200);
        header('Content-Type: application/json');
        echo json_encode(['success' => true, 'data' => $result['data'], 'meta' => $result['meta']]);
        exit;
    }

    public function internLogs(array $params): never
    {
        $payload  = AuthMiddleware::handle();
        $internId = (int) ($params['intern_id'] ?? 0);

        if ($payload->role === 'intern') {
            $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
            $stmt->execute([':uid' => $payload->user_id]);
            if ((int) $stmt->fetchColumn() !== $internId) Response::error('Forbidden', 403);
        }

        $filters = [
            'intern_id' => $internId,
            'status'    => Sanitizer::string($_GET['status'] ?? ''),
            'from'      => Sanitizer::string($_GET['from']   ?? ''),
            'to'        => Sanitizer::string($_GET['to']     ?? ''),
            'page'      => (int) ($_GET['page']     ?? 1),
            'per_page'  => (int) ($_GET['per_page'] ?? 20),
        ];

        $model  = new AttendanceLog($this->db);
        $result = $model->findAll(array_filter($filters, fn($v) => $v !== '' && $v !== null));

        http_response_code(200);
        header('Content-Type: application/json');
        echo json_encode(['success' => true, 'data' => $result['data'], 'meta' => $result['meta']]);
        exit;
    }

    public function timeIn(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())->required($body, ['date', 'time_in'])->date($body, 'date');
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $date = $body['date'];
        if ($date > date('Y-m-d')) Response::error('Future dates are not allowed.', 422);

        // Get intern ID
        $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $internId = (int) $stmt->fetchColumn();
        if (!$internId) Response::error('Intern profile not found.', 404);

        // Check duplicate
        $stmt = $this->db->prepare('SELECT id FROM attendance_logs WHERE intern_id = :id AND log_date = :date LIMIT 1');
        $stmt->execute([':id' => $internId, ':date' => $date]);
        if ($stmt->fetchColumn()) Response::error('Already timed in today.', 409);

        $model = new AttendanceLog($this->db);
        $logId = $model->timeIn($internId, $date, Sanitizer::string($body['time_in']));

        (new ActivityLog($this->db))->log($payload->user_id, 'time_in', "Timed in for $date");

        Response::success($model->find($logId), 'Time in recorded', 201);
    }

    public function timeOut(): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())->required($body, ['log_id', 'time_out']);
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $model = new AttendanceLog($this->db);
        $log   = $model->find((int) $body['log_id']);

        if (!$log) Response::error('Log not found.', 404);
        if ($log['time_out']) Response::error('Already timed out.', 422);

        $timeIn  = new DateTime($log['time_in']);
        $timeOut = new DateTime($log['log_date'] . ' ' . $body['time_out'] . ':00');
        $hours   = round($timeOut->diff($timeIn)->h + $timeOut->diff($timeIn)->i / 60, 2);

        if ($hours > 8) Response::error('Cannot exceed 8 hours per day.', 422);
        if ($hours <= 0) Response::error('Time out must be after time in.', 422);

        $model->timeOut((int) $body['log_id'], $log['log_date'] . ' ' . $body['time_out'] . ':00', $hours);

        (new ActivityLog($this->db))->log($payload->user_id, 'time_out', "Timed out — {$hours}h recorded");

        Response::success($model->find((int) $body['log_id']), 'Time out recorded');
    }

    public function deleteLog(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'intern');

        $id = (int) ($params['id'] ?? 0);

        $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $payload->user_id]);
        $internId = (int) $stmt->fetchColumn();
        if (!$internId) Response::error('Intern profile not found.', 404);

        $model   = new AttendanceLog($this->db);
        $deleted = $model->deletePending($id, $internId);
        if (!$deleted) Response::error('Log not found or not deletable.', 404);

        Response::success(null, 'Log deleted');
    }

    public function progressBreakdown(array $params): never
    {
        $payload  = AuthMiddleware::handle();
        $internId = (int) ($params['intern_id'] ?? 0);

        if ($payload->role === 'intern') {
            $stmt = $this->db->prepare('SELECT id FROM interns WHERE user_id = :uid LIMIT 1');
            $stmt->execute([':uid' => $payload->user_id]);
            if ((int) $stmt->fetchColumn() !== $internId) Response::error('Forbidden', 403);
        }

        $model = new AttendanceLog($this->db);
        Response::success([
            'weekly'  => $model->weeklyBreakdown($internId),
            'monthly' => $model->monthlyBreakdown($internId),
        ]);
    }

    public function approve(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $id   = (int) ($params['id'] ?? 0);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $model = new AttendanceLog($this->db);
        $log   = $model->find($id);
        if (!$log) Response::error('Log not found.', 404);
        if ($log['status'] !== 'pending') Response::error('Log is not pending.', 422);

        $this->db->beginTransaction();
        try {
            $model->approve($id, $payload->user_id, $body['remarks'] ?? null);

            // Update progress
            $stmt = $this->db->prepare(
                'UPDATE ojt_progress p
                 JOIN interns i ON i.id = p.intern_id
                 SET p.hours_rendered  = p.hours_rendered + :hours,
                     p.remaining_hours = GREATEST(i.required_hours - (p.hours_rendered + :hours2), 0),
                     p.completion_pct  = LEAST(((p.hours_rendered + :hours3) / i.required_hours) * 100, 100)
                 WHERE p.intern_id = :intern_id'
            );
            $stmt->execute([
                ':hours'     => $log['hours'],
                ':hours2'    => $log['hours'],
                ':hours3'    => $log['hours'],
                ':intern_id' => $log['intern_id'],
            ]);

            $this->db->commit();

            (new ActivityLog($this->db))->log(
                $payload->user_id, 'log_approved',
                "{$log['intern_name']}'s log for {$log['log_date']} approved"
            );

            // Send email (non-blocking — errors are logged, not thrown)
            $intern = $this->getInternContact((int) $log['intern_id']);
            if ($intern) MailService::approvedLog($intern['email'], $intern['name'], $log['log_date'], (float) $log['hours']);

            Response::success($model->find($id), 'Log approved');
        } catch (\Throwable $e) {
            $this->db->rollBack();
            error_log($e->getMessage());
            Response::error('Failed to approve log.', 500);
        }
    }

    public function reject(array $params): never
    {
        $payload = AuthMiddleware::handle();
        AuthMiddleware::requireRole($payload, 'admin', 'supervisor');

        $id   = (int) ($params['id'] ?? 0);
        $body = json_decode(file_get_contents('php://input'), true) ?? [];

        $validator = (new Validator())->required($body, ['remarks']);
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        $model = new AttendanceLog($this->db);
        $log   = $model->find($id);
        if (!$log) Response::error('Log not found.', 404);
        if ($log['status'] !== 'pending') Response::error('Log is not pending.', 422);

        $model->reject($id, $payload->user_id, Sanitizer::string($body['remarks']));

        (new ActivityLog($this->db))->log(
            $payload->user_id, 'log_rejected',
            "{$log['intern_name']}'s log for {$log['log_date']} rejected"
        );

        // Send email
        $intern = $this->getInternContact((int) $log['intern_id']);
        if ($intern) MailService::rejectedLog($intern['email'], $intern['name'], $log['log_date'], Sanitizer::string($body['remarks']));

        Response::success($model->find($id), 'Log rejected');
    }

    private function getInternContact(int $internId): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT u.email, CONCAT(i.first_name, " ", i.last_name) AS name
             FROM interns i JOIN users u ON u.id = i.user_id
             WHERE i.id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $internId]);
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
    }
}

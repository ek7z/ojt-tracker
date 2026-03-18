<?php

use Firebase\JWT\JWT;

class AuthController
{
    public function __construct(private PDO $db) {}

    public function login(): never
    {
        $body = $this->json();

        $validator = (new Validator())
            ->required($body, ['email', 'password'])
            ->email($body, 'email');

        if ($validator->fails()) {
            Response::error('Validation failed', 422, $validator->errors());
        }

        $email = Sanitizer::email($body['email']);
        $ip    = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

        // Rate limiting — max 5 attempts per IP per 15 min
        $this->checkRateLimit($ip);

        $userModel = new User($this->db);
        $user      = $userModel->findByEmail($email);

        if ($user === null || !password_verify($body['password'], $user['password_hash'])) {
            $this->recordFailedAttempt($ip);
            Response::error('Invalid email or password.', 401);
        }

        if (!$user['is_active']) {
            Response::error('Account is deactivated.', 403);
        }

        $this->clearAttempts($ip);
        $token = $this->generateToken($user);

        Response::success([
            'token' => $token,
            'user'  => [
                'id'    => $user['id'],
                'email' => $user['email'],
                'role'  => $user['role'],
            ],
        ], 'Login successful');
    }

    public function logout(): never
    {
        // Stateless JWT — client clears token; server-side blacklist can be added later
        Response::success(null, 'Logged out');
    }

    public function changePassword(): never
    {
        $payload = AuthMiddleware::handle();
        $body    = $this->json();

        $validator = (new Validator())->required($body, ['current_password', 'new_password']);
        if ($validator->fails()) Response::error('Validation failed', 422, $validator->errors());

        if (strlen($body['new_password']) < 8) {
            Response::error('Validation failed', 422, ['new_password' => 'Minimum 8 characters.']);
        }

        $userModel = new User($this->db);
        $stmt      = $this->db->prepare('SELECT email FROM users WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $payload->user_id]);
        $email = $stmt->fetchColumn();
        $user  = $userModel->findByEmail($email);

        if (!$user || !password_verify($body['current_password'], $user['password_hash'])) {
            Response::error('Current password is incorrect.', 422);
        }

        $newHash = password_hash($body['new_password'], PASSWORD_BCRYPT, ['cost' => 12]);
        $userModel->updatePassword((int) $payload->user_id, $newHash);

        Response::success(null, 'Password changed successfully.');
    }

    public function me(): never
    {
        $payload   = AuthMiddleware::handle();
        $userModel = new User($this->db);
        $user      = $userModel->find((int) $payload->user_id);

        if ($user === null) {
            Response::error('User not found', 404);
        }

        Response::success(['user' => $user]);
    }

    private function checkRateLimit(string $ip): void
    {
        $stmt = $this->db->prepare(
            'SELECT COUNT(*) FROM login_attempts
             WHERE ip = :ip AND attempted_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)'
        );
        $stmt->execute([':ip' => $ip]);
        if ((int) $stmt->fetchColumn() >= 5) {
            Response::error('Too many login attempts. Please try again in 15 minutes.', 429);
        }
    }

    private function recordFailedAttempt(string $ip): void
    {
        $stmt = $this->db->prepare('INSERT INTO login_attempts (ip) VALUES (:ip)');
        $stmt->execute([':ip' => $ip]);
    }

    private function clearAttempts(string $ip): void
    {
        $stmt = $this->db->prepare('DELETE FROM login_attempts WHERE ip = :ip');
        $stmt->execute([':ip' => $ip]);
    }

    private function generateToken(array $user): string
    {
        $secret  = $_ENV['JWT_SECRET'] ?? '';
        $expiry  = (int) ($_ENV['JWT_EXPIRY'] ?? 28800);

        $payload = [
            'user_id' => $user['id'],
            'email'   => $user['email'],
            'role'    => $user['role'],
            'iat'     => time(),
            'exp'     => time() + $expiry,
        ];

        return JWT::encode($payload, $secret, 'HS256');
    }

    private function json(): array
    {
        $raw = file_get_contents('php://input');
        return json_decode($raw, true) ?? [];
    }
}

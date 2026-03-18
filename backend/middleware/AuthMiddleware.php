<?php

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;
use Firebase\JWT\SignatureInvalidException;

class AuthMiddleware
{
    public static function handle(): object
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';

        if (!str_starts_with($header, 'Bearer ')) {
            Response::error('Unauthorized', 401);
        }

        $token = substr($header, 7);

        try {
            $secret = $_ENV['JWT_SECRET'] ?? '';
            $decoded = JWT::decode($token, new Key($secret, 'HS256'));
            return $decoded;
        } catch (ExpiredException) {
            Response::error('Token expired', 401);
        } catch (SignatureInvalidException) {
            Response::error('Invalid token', 401);
        } catch (Exception) {
            Response::error('Unauthorized', 401);
        }
    }

    public static function requireRole(object $payload, string ...$roles): void
    {
        if (!in_array($payload->role, $roles, true)) {
            Response::error('Forbidden', 403);
        }
    }
}

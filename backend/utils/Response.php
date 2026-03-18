<?php

class Response
{
    public static function success(mixed $data, string $message = 'OK', int $status = 200, ?array $meta = null): never
    {
        http_response_code($status);
        header('Content-Type: application/json');
        $body = ['success' => true, 'data' => $data, 'message' => $message];
        if ($meta !== null) $body['meta'] = $meta;
        echo json_encode($body);
        exit;
    }

    public static function error(string $message, int $status = 400, ?array $errors = null): never
    {
        http_response_code($status);
        header('Content-Type: application/json');
        $body = ['success' => false, 'error' => $message, 'code' => $status];
        if ($errors !== null) {
            $body['errors'] = $errors;
        }
        echo json_encode($body);
        exit;
    }
}

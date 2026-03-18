<?php

class Sanitizer
{
    public static function string(mixed $value): string
    {
        return htmlspecialchars(strip_tags(trim((string) $value)), ENT_QUOTES, 'UTF-8');
    }

    public static function email(mixed $value): string
    {
        return filter_var(trim((string) $value), FILTER_SANITIZE_EMAIL);
    }

    public static function int(mixed $value): int
    {
        return (int) filter_var($value, FILTER_SANITIZE_NUMBER_INT);
    }

    public static function array(array $data, array $allowedKeys): array
    {
        $clean = [];
        foreach ($allowedKeys as $key) {
            if (isset($data[$key])) {
                $clean[$key] = is_string($data[$key])
                    ? self::string($data[$key])
                    : $data[$key];
            }
        }
        return $clean;
    }
}

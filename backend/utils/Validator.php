<?php

class Validator
{
    private array $errors = [];

    public function required(array $data, array $fields): self
    {
        foreach ($fields as $field) {
            if (empty($data[$field]) && $data[$field] !== '0') {
                $this->errors[$field] = "$field is required.";
            }
        }
        return $this;
    }

    public function email(array $data, string $field): self
    {
        if (!empty($data[$field]) && !filter_var($data[$field], FILTER_VALIDATE_EMAIL)) {
            $this->errors[$field] = "Invalid email format.";
        }
        return $this;
    }

    public function minLength(array $data, string $field, int $min): self
    {
        if (!empty($data[$field]) && strlen($data[$field]) < $min) {
            $this->errors[$field] = "$field must be at least $min characters.";
        }
        return $this;
    }

    public function date(array $data, string $field, string $format = 'Y-m-d'): self
    {
        if (!empty($data[$field])) {
            $d = DateTime::createFromFormat($format, $data[$field]);
            if (!$d || $d->format($format) !== $data[$field]) {
                $this->errors[$field] = "$field must be a valid date ($format).";
            }
        }
        return $this;
    }

    public function enum(array $data, string $field, array $allowed): self
    {
        if (!empty($data[$field]) && !in_array($data[$field], $allowed, true)) {
            $this->errors[$field] = "$field must be one of: " . implode(', ', $allowed) . '.';
        }
        return $this;
    }

    public function fails(): bool
    {
        return !empty($this->errors);
    }

    public function errors(): array
    {
        return $this->errors;
    }
}

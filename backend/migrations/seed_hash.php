<?php
// Run: php seed_hash.php
// Copy the output hashes into 006_seed_dev_users.sql

$password = 'Admin@1234';
$hash     = password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);

echo "Password : $password\n";
echo "Hash     : $hash\n";

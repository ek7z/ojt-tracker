<?php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

class MailService
{
    public static function send(string $toEmail, string $toName, string $subject, string $body): void
    {
        $mail = new PHPMailer(true);
        try {
            $mail->isSMTP();
            $mail->Host       = $_ENV['MAIL_HOST']     ?? 'smtp.gmail.com';
            $mail->SMTPAuth   = true;
            $mail->Username   = $_ENV['MAIL_USERNAME'] ?? '';
            $mail->Password   = $_ENV['MAIL_PASSWORD'] ?? '';
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port       = (int) ($_ENV['MAIL_PORT'] ?? 587);

            $mail->setFrom($_ENV['MAIL_FROM'] ?? '', $_ENV['MAIL_FROM_NAME'] ?? 'OJT Tracker');
            $mail->addAddress($toEmail, $toName);

            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body    = $body;

            $mail->send();
        } catch (Exception $e) {
            error_log('Mailer error: ' . $mail->ErrorInfo);
        }
    }

    public static function approvedLog(string $email, string $name, string $date, float $hours): void
    {
        self::send(
            $email,
            $name,
            'Attendance Log Approved',
            "<p>Hi <strong>{$name}</strong>,</p>
             <p>Your attendance log for <strong>{$date}</strong> ({$hours} hrs) has been <strong style='color:green'>approved</strong>.</p>
             <p>Your OJT progress has been updated.</p>
             <br><p>— OJT Tracker</p>"
        );
    }

    public static function rejectedLog(string $email, string $name, string $date, string $remarks): void
    {
        self::send(
            $email,
            $name,
            'Attendance Log Rejected',
            "<p>Hi <strong>{$name}</strong>,</p>
             <p>Your attendance log for <strong>{$date}</strong> has been <strong style='color:red'>rejected</strong>.</p>
             <p><strong>Reason:</strong> {$remarks}</p>
             <br><p>— OJT Tracker</p>"
        );
    }
}

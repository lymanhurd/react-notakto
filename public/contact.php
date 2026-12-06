<?php
/**
 * Contact form endpoint for lymanslogicgames.com (the form is /contact/).
 *
 * Vite copies this file unchanged into dist/, and Hostinger's web hosting runs it
 * with PHP. It emails the visitor's message to TO_ADDRESS with PHP's mail(), so the
 * address never appears in the page and no outside form service is involved.
 * If PHP isn't running, the page sees a non-JSON answer and offers a mailto link.
 *
 * Spam guards: a hidden field people never fill in, a minimum time on the page,
 * length limits, and at most RATE_LIMIT messages an hour from one IP address.
 * Header injection: only the validated email address reaches a header, and the
 * subject is fixed text plus a name with line breaks removed, MIME-encoded.
 */

const TO_ADDRESS = 'lyman@lymanslogicgames.com';
// Hostinger delivers mail() reliably only when From is a mailbox on the site's own domain.
const FROM_ADDRESS = 'lyman@lymanslogicgames.com';
const MIN_SECONDS = 3;
const RATE_LIMIT = 5;
const MAX_MESSAGE = 5000;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

function field(string $key, int $max): string {
    $value = isset($_POST[$key]) && is_string($_POST[$key]) ? trim($_POST[$key]) : '';
    return strlen($value) > $max ? '' : $value;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, ['ok' => false, 'error' => 'method']);
}

// Bots: answer as if it worked, and send nothing.
$elapsed = isset($_POST['elapsed']) ? (int) $_POST['elapsed'] : 0;
if (field('website', 1000) !== '' || $elapsed < MIN_SECONDS) {
    reply(200, ['ok' => true]);
}

$name = preg_replace('/[\r\n\t]+/', ' ', field('name', 100));
$email = field('email', 200);
$message = field('message', MAX_MESSAGE * 2); // characters, not bytes: allow for UTF-8
$section = field('section', 20) === 'computing' ? 'Computing in the Small' : 'The Mathematics of Games';

if ($message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) {
    reply(400, ['ok' => false, 'error' => 'invalid']);
}

// Rate limit per IP address, kept in the system temp folder.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$stamp = sys_get_temp_dir() . '/llg-contact-' . hash('sha256', $ip);
$now = time();
$recent = [];
if (is_readable($stamp)) {
    foreach (explode("\n", (string) file_get_contents($stamp)) as $t) {
        if ($t !== '' && $now - (int) $t < 3600) $recent[] = (int) $t;
    }
}
if (count($recent) >= RATE_LIMIT) {
    reply(429, ['ok' => false, 'error' => 'rate']);
}
$recent[] = $now;
@file_put_contents($stamp, implode("\n", $recent));

$subject = "Lyman's Logic Games: message from " . ($name !== '' ? $name : $email);
$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

$body = "From: " . ($name !== '' ? "$name <$email>" : $email) . "\n"
    . "Section: $section\n"
    . "Sent: " . gmdate('Y-m-d H:i') . " UTC\n\n"
    . str_replace("\r\n", "\n", $message) . "\n";

$headers = implode("\r\n", [
    "From: Lyman's Logic Games <" . FROM_ADDRESS . ">",
    "Reply-To: $email",
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

if (!mail(TO_ADDRESS, $encodedSubject, $body, $headers)) {
    reply(500, ['ok' => false, 'error' => 'mail']);
}
reply(200, ['ok' => true]);

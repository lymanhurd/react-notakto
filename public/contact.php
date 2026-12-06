<?php
/**
 * Contact form endpoint for lymanslogicgames.com (the form is /contact/).
 *
 * Vite copies this file unchanged into dist/, and Hostinger's web hosting runs it
 * with PHP. It emails the visitor's message to TO_ADDRESS, so the address never
 * appears in the page and no outside form service is involved. If PHP isn't
 * running, the page sees a non-JSON answer and offers a mailto link.
 *
 * Sending: when contact-config.php is present (the deploy writes it from the
 * CONTACT_SMTP_PASSWORD secret), the message goes out through the mailbox's own
 * SMTP server (Titan), logged in, so it is DKIM-signed and passes SPF/DMARC.
 * Mail from PHP's mail() has none of that: it reaches the Titan inbox, but the
 * mailbox's forwarding rule won't pass it on to another provider. mail() is only
 * the fallback when there's no config.
 *
 * Spam guards: a hidden field people never fill in, a minimum time on the page,
 * length limits, and at most RATE_LIMIT messages an hour from one IP address.
 * Header injection: only the validated email address reaches a header, and the
 * subject is fixed text plus a name with line breaks removed, MIME-encoded.
 */

const TO_ADDRESS = 'lyman@lymanslogicgames.com';
// From for PHP mail(), the fallback. Over SMTP, From is the mailbox the script logs in as.
const FROM_ADDRESS = 'lyman@lymanslogicgames.com';
const MIN_SECONDS = 3;
const RATE_LIMIT = 5;
const MAX_MESSAGE = 5000;

// SMTP settings written at deploy time; see the file's header. Never in the repository.
define('LLG_CONTACT', true);
$config = is_readable(__DIR__ . '/contact-config.php') ? require __DIR__ . '/contact-config.php' : null;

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

$subject = "Lyman's Logic Games: message from " . ($name !== '' ? $name : $email);
$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';

$body = "From: " . ($name !== '' ? "$name <$email>" : $email) . "\n"
    . "Section: $section\n"
    . "Sent: " . gmdate('Y-m-d H:i') . " UTC\n\n"
    . str_replace("\r\n", "\n", $message) . "\n";

if (is_array($config) && ($config['password'] ?? '') !== '') {
    $sent = smtp_send($config, $encodedSubject, $body, $email, $detail);
} else {
    $headers = implode("\r\n", [
        "From: Lyman's Logic Games <" . FROM_ADDRESS . ">",
        "Reply-To: $email",
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    $sent = mail(TO_ADDRESS, $encodedSubject, $body, $headers);
}

if (!$sent) {
    // detail names the step that failed and the server's answer; never the password.
    reply(500, ['ok' => false, 'error' => 'mail', 'detail' => $detail ?? 'mail() returned false']);
}
// Only messages that went out count toward the hourly limit.
$recent[] = $now;
@file_put_contents($stamp, implode("\n", $recent));
reply(200, ['ok' => true]);

/**
 * Send one plain-text message over SMTP with AUTH LOGIN.
 * $config: host (default smtp.titan.email), port (465), secure ('ssl' for implicit
 * TLS, 'tls' for STARTTLS, 'none' for local tests), username (FROM_ADDRESS), password.
 * The message is From the mailbox it logs in as, since Titan only sends as that.
 */
function smtp_send(array $config, string $subject, string $body, string $replyTo, ?string &$detail = null): bool {
    $host = $config['host'] ?? 'smtp.titan.email';
    $port = (int) ($config['port'] ?? 465);
    $secure = $config['secure'] ?? 'ssl';
    $user = $config['username'] ?? FROM_ADDRESS;
    $from = "Lyman's Logic Games <$user>";

    $socket = @stream_socket_client(($secure === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, 15);
    if (!$socket) {
        $why = $errstr !== '' ? $errstr : (error_get_last()['message'] ?? 'unknown error');
        $detail = "connect $host:$port: $why ($errno)";
        error_log("contact.php: SMTP $detail");
        return false;
    }
    stream_set_timeout($socket, 15);

    // Each step has a label for the error detail, so a failure never echoes what was sent.
    $expect = function (string $codes, string $step) use ($socket, &$detail): bool {
        $line = '';
        while (($l = fgets($socket, 1024)) !== false) {
            $line = $l;
            if (strlen($l) < 4 || $l[3] !== '-') break; // last line of a multi-line reply
        }
        if ($line === '' || strpos($codes, substr($line, 0, 3)) === false) {
            $detail = "$step: " . ($line === '' ? 'no reply' : substr(trim($line), 0, 200));
            error_log("contact.php: SMTP $detail");
            return false;
        }
        return true;
    };
    $say = function (string $cmd, string $codes, string $step) use ($socket, $expect): bool {
        fwrite($socket, $cmd . "\r\n");
        return $expect($codes, $step);
    };

    $domain = substr(strrchr($user, '@'), 1);
    $ok = $expect('220', 'greeting') && $say("EHLO $domain", '250', 'EHLO');
    if ($ok && $secure === 'tls') {
        $ok = $say('STARTTLS', '220', 'STARTTLS')
            && (stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLS_CLIENT) || !($detail = 'TLS handshake failed'))
            && $say("EHLO $domain", '250', 'EHLO after STARTTLS');
    }
    $ok = $ok
        && $say('AUTH LOGIN', '334', 'AUTH LOGIN')
        && $say(base64_encode($user), '334', "username $user")
        && $say(base64_encode($config['password']), '235', 'password')
        && $say("MAIL FROM:<$user>", '250', 'MAIL FROM')
        && $say('RCPT TO:<' . TO_ADDRESS . '>', '250 251', 'RCPT TO')
        && $say('DATA', '354', 'DATA');

    if ($ok) {
        $headers = [
            'Date: ' . date('r'),
            "From: $from",
            'To: <' . TO_ADDRESS . '>',
            "Reply-To: $replyTo",
            "Subject: $subject",
            'Message-ID: <' . bin2hex(random_bytes(12)) . "@$domain>",
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
        ];
        // base64 keeps lines short and leaves no line starting with a dot.
        $data = implode("\r\n", $headers) . "\r\n\r\n" . rtrim(chunk_split(base64_encode($body), 76, "\r\n")) . "\r\n.";
        $ok = $say($data, '250', 'message');
    }
    @fwrite($socket, "QUIT\r\n");
    fclose($socket);
    return $ok;
}

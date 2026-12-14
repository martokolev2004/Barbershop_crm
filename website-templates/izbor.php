<?php
// Приема избора на стил от бутона „Избирам този стил“ и го изпраща по имейл.
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

$TO = 'your-email@example.com'; // set the real recipient on the server

function out($ok, $err = '') {
    echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $err], JSON_UNESCAPED_UNICODE);
    exit;
}
function field($k, $max = 200, $multiline = false) {
    $v = isset($_POST[$k]) ? (string)$_POST[$k] : '';
    if (!$multiline) $v = str_replace(["\r", "\n"], ' ', $v);
    return trim(mb_substr($v, 0, $max, 'UTF-8'));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); out(false, 'Невалидна заявка.'); }

// Капан за ботове: истинските хора не виждат това поле.
if (field('website') !== '') out(true);

// Ограничение: до 5 изпращания на час от един адрес.
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$rl = sys_get_temp_dir() . '/tv_izbor_' . md5($ip);
$hits = [];
if (is_file($rl)) $hits = array_filter(array_map('intval', explode(',', (string)@file_get_contents($rl))), function ($t) { return $t > time() - 3600; });
if (count($hits) >= 5) { http_response_code(429); out(false, 'Твърде много опити. Опитайте отново след малко.'); }

$code  = strtoupper(field('code', 10));
$tname = field('tname', 80);
$name  = field('name', 100);
$shop  = field('shop', 120);
$phone = field('phone', 40);
$email = field('email', 120);
$city  = field('city', 80);
$note  = field('note', 1500, true);

if (!preg_match('/^B\d{2,3}$/', $code)) out(false, 'Невалиден код на стил.');
if (mb_strlen($name, 'UTF-8') < 2) out(false, 'Моля, въведете вашето име.');
if (strlen(preg_replace('/\D/', '', $phone)) < 6) out(false, 'Моля, въведете телефон за връзка.');
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) out(false, 'Имейлът не изглежда правилен.');

$body = "Нов избор на стил от testvane.org\n\n"
      . "Стил: $code — $tname\n"
      . "Име: $name\n"
      . "Бръснарница: " . ($shop !== '' ? $shop : '—') . "\n"
      . "Телефон: $phone\n"
      . "Имейл: " . ($email !== '' ? $email : '—') . "\n"
      . "Град: " . ($city !== '' ? $city : '—') . "\n"
      . "Бележка: " . ($note !== '' ? $note : '—') . "\n\n"
      . "Шаблон: https://testvane.org/barber/" . strtolower($code) . "/\n"
      . "Изпратено: " . date('d.m.Y H:i') . "\n";

$subject = '=?UTF-8?B?' . base64_encode("Избран стил $code — $name") . '?=';
$headers = "From: Testvane <noreply@testvane.org>\r\n"
         . ($email !== '' ? "Reply-To: $email\r\n" : '')
         . "MIME-Version: 1.0\r\n"
         . "Content-Type: text/plain; charset=UTF-8\r\n"
         . "Content-Transfer-Encoding: 8bit\r\n";

if (!@mail($TO, $subject, $body, $headers)) { http_response_code(500); out(false, 'Не успяхме да изпратим формата. Обадете ни се на 0888 000 000.'); }

$hits[] = time();
@file_put_contents($rl, implode(',', $hits));
out(true);

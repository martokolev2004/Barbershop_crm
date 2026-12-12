<?php
// Приема избора на стил от каталога и го изпраща по имейл.
// Смени адреса по-долу, ако искаш писмата да отиват другаде.
const TO = '__TO__';
const FROM = 'noreply@testvane.org';

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
function out($ok, $err = '') { echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $err], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); out(false, 'Невалидна заявка.'); }
if (!empty($_POST['website'])) out(true); // капан за ботове

function field($k, $max) { $v = trim((string)($_POST[$k] ?? '')); $v = str_replace(["\r", "\0"], '', $v); return mb_substr($v, 0, $max); }
$style = field('style', 150); $name = field('name', 100); $biz = field('business', 120);
$phone = field('phone', 40); $email = field('email', 120); $note = field('note', 2000);
if ($name === '' || $phone === '') out(false, 'Моля, попълнете име и телефон.');
if ($style === '') out(false, 'Не е избран стил.');
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) out(false, 'Невалиден имейл адрес.');
$one = fn($s) => str_replace("\n", ' ', $s);

$subject = '=?UTF-8?B?' . base64_encode('Избран стил: ' . $one($style) . ' – ' . $one($name)) . '?=';
$body = "Нов избор от каталога с шаблони\n\n"
      . "Стил:     $style\nИме:      $name\nБизнес:   $biz\nТелефон:  $phone\nИмейл:    $email\n\nБележка:\n$note\n\n"
      . 'Изпратено: ' . date('d.m.Y H:i') . "\nIP: " . ($_SERVER['REMOTE_ADDR'] ?? '') . "\n";
$headers = "From: Каталог шаблони <" . FROM . ">\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\nMIME-Version: 1.0\r\n";
if ($email !== '') $headers .= 'Reply-To: ' . $email . "\r\n";
if (@mail(TO, $subject, $body, $headers, '-f' . FROM)) out(true);
http_response_code(500);
out(false, 'Писмото не можа да бъде изпратено. Моля, обадете ни се.');

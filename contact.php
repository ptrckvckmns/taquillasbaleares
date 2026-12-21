<?php
/* =========================================================
   Taquillas Baleares — contactformulier (contact.php)

   Verstuurt de inzending van contact.html als e-mail naar
   het adres hieronder. Werkt op elke host met PHP (Xel).

   Antwoord:
   - met  X-Requested-With: fetch  of  Accept: application/json
     -> JSON  {"ok":true|false,"message":"..."}
   - anders (formulier zonder JavaScript)
     -> redirect naar contact.html?enviado=1 of contact.html?error=1
   ========================================================= */

/* ---------- Instellingen ---------- */

$TO             = 'stefan@taquillasbaleares.es';   // ontvanger
$FROM           = 'no-reply@taquillasbaleares.es'; // afzender (zelfde domein als de mail)
$SUBJECT_PREFIX = '[Web] ';
$USE_ENVELOPE   = true;   // zet '-f afzender' mee aan sendmail; zet op false bij problemen

$MIN_SECONDS = 3;      // sneller ingevuld dan dit = spam
$MAX_AGE     = 7200;   // formulier ouder dan 2 uur = verlopen
$MAX_NAME    = 120;
$MAX_MESSAGE = 5000;
$HONEYPOT    = 'website';   // verborgen veld dat leeg moet blijven

/* ---------- Helpers ---------- */

/**
 * Beëindigt het verzoek met een antwoord (JSON of redirect).
 */
function tb_reply($want_json, $ok, $message, $code = 200)
{
    if ($want_json) {
        if (!headers_sent()) {
            http_response_code($code);
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store');
        }
        echo json_encode(
            array('ok' => (bool) $ok, 'message' => $message),
            JSON_UNESCAPED_UNICODE
        );
    } else {
        $target = $ok ? 'contact.html?enviado=1' : 'contact.html?error=1';
        if (!headers_sent()) {
            header('Location: ' . $target . '#contact-form', true, 303);
        }
    }
    exit;
}

/**
 * Haalt regeleinden uit een koptekst-waarde (voorkomt header-injectie).
 */
function tb_clean($value, $max_len)
{
    $value = str_replace(array("\r", "\n", "\0"), ' ', (string) $value);
    $value = trim($value);
    if (strlen($value) > $max_len) {
        $value = substr($value, 0, $max_len);
    }
    return $value;
}

/* ---------- Verzoek uitlezen ---------- */

$want_json = false;
if (isset($_SERVER['HTTP_X_REQUESTED_WITH'])
    && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'fetch') {
    $want_json = true;
}
if (isset($_SERVER['HTTP_ACCEPT'])
    && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false) {
    $want_json = true;
}

$method = isset($_SERVER['REQUEST_METHOD']) ? strtoupper($_SERVER['REQUEST_METHOD']) : 'GET';

/* Alleen POST; wie de pagina direct opent sturen we terug naar het formulier. */
if ($method !== 'POST') {
    if ($want_json) {
        tb_reply(true, false, 'Método no permitido.', 405);
    }
    if (!headers_sent()) {
        header('Location: contact.html', true, 303);
    }
    exit;
}

$name    = isset($_POST['name'])    ? tb_clean($_POST['name'], $MAX_NAME)       : '';
$email   = isset($_POST['email'])   ? tb_clean($_POST['email'], 190)            : '';
$phone   = isset($_POST['phone'])   ? tb_clean($_POST['phone'], 60)             : '';
$subject = isset($_POST['subject']) ? tb_clean($_POST['subject'], 100)          : 'Información general';
$message = isset($_POST['message']) ? trim((string) $_POST['message'])          : '';
$consent = isset($_POST['consent']) && $_POST['consent'] !== '';

/* ---------- Spamcontrole 1: honingpot ---------- */
/* Bot vult dit onzichtbare veld in. We doen alsof het gelukt is. */
if (isset($_POST[$HONEYPOT]) && trim((string) $_POST[$HONEYPOT]) !== '') {
    tb_reply($want_json, true, 'Gracias. Su mensaje se ha enviado.', 200);
}

/* ---------- Spamcontrole 2: tijd tussen openen en verzenden ---------- */
if (isset($_POST['_ts']) && trim((string) $_POST['_ts']) !== '') {
    $ts   = (int) $_POST['_ts'];
    $age  = time() - $ts;
    if ($age >= 0 && $age < $MIN_SECONDS) {
        tb_reply($want_json, false,
            'El formulario se ha enviado demasiado rápido. Inténtelo de nuevo o escríbanos a '
            . $TO . '.', 429);
    }
    if ($age > $MAX_AGE) {
        tb_reply($want_json, false,
            'El formulario ha caducado. Recargue la página e inténtelo de nuevo.', 400);
    }
}

/* ---------- Validatie ---------- */

if ($name === '') {
    tb_reply($want_json, false, 'Indique su nombre.', 422);
}

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    tb_reply($want_json, false, 'Indique una dirección de email válida.', 422);
}

if ($message === '') {
    tb_reply($want_json, false, 'Escriba su mensaje.', 422);
}

if (strlen($message) > $MAX_MESSAGE) {
    tb_reply($want_json, false,
        'El mensaje es demasiado largo (máximo ' . $MAX_MESSAGE . ' caracteres).', 422);
}

if (!$consent) {
    tb_reply($want_json, false,
        'Debe aceptar que sus datos se utilicen para responder a su consulta.', 422);
}

if ($subject === '') {
    $subject = 'Información general';
}

/* ---------- E-mail opbouwen ---------- */

$ip        = isset($_SERVER['REMOTE_ADDR'])    ? $_SERVER['REMOTE_ADDR'] : '';
$useragent = isset($_SERVER['HTTP_USER_AGENT']) ? tb_clean($_SERVER['HTTP_USER_AGENT'], 250) : '';

$lines = array(
    'Nuevo mensaje desde el formulario web de taquillasbaleares.es',
    '',
    'Nombre:   ' . $name,
    'Email:    ' . $email,
    'Teléfono: ' . ($phone !== '' ? $phone : '-'),
    'Asunto:   ' . $subject,
    '',
    'Mensaje:',
    $message,
    '',
    '---',
    'Fecha:     ' . date('Y-m-d H:i:s'),
    'IP:        ' . $ip,
    'Navegador: ' . $useragent,
);

$body = implode("\n", $lines);

$headers   = array();
$headers[] = 'From: Taquillas Baleares <' . $FROM . '>';
$headers[] = 'Reply-To: ' . $name . ' <' . $email . '>';
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';
$headers[] = 'Content-Transfer-Encoding: 8bit';
$headers[] = 'X-Mailer: PHP/' . phpversion();

$subject_enc = '=?UTF-8?B?' . base64_encode($SUBJECT_PREFIX . $subject) . '?=';

/* ---------- Verzenden ---------- */

$params = $USE_ENVELOPE ? ('-f' . $FROM) : '';
$sent   = @mail($TO, $subject_enc, $body, implode("\r\n", $headers), $params);

if (!$sent) {
    tb_reply($want_json, false,
        'No se ha podido enviar el mensaje. Inténtelo de nuevo dentro de unos minutos o escríbanos '
        . 'directamente a ' . $TO . '.', 500);
}

tb_reply($want_json, true, 'Gracias ' . $name . '. Su mensaje se ha enviado correctamente.', 200);

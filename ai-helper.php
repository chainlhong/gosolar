<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

// ใส่ Gemini API Key ที่ได้จาก Google AI Studio (https://aistudio.google.com/apikey) ลงในไฟล์นี้บน cPanel เท่านั้น (ห้าม push key จริงขึ้น GitHub)
$GEMINI_API_KEY = getenv('GEMINI_API_KEY') ?: '';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
  exit;
}

if (!$GEMINI_API_KEY) {
  http_response_code(503);
  echo json_encode([
    'ok' => false,
    'error' => 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในไฟล์ ai-helper.php บน cPanel',
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!is_array($input)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'Invalid JSON payload']);
  exit;
}

$title = trim((string)($input['title'] ?? ''));
$moduleLabel = trim((string)($input['moduleLabel'] ?? ''));
$activityDate = trim((string)($input['activityDate'] ?? ''));
$scoutUnit = trim((string)($input['scoutUnit'] ?? ''));
$province = trim((string)($input['province'] ?? ''));
$notes = trim((string)($input['notes'] ?? ''));
$images = is_array($input['images'] ?? null) ? array_slice($input['images'], 0, 2) : [];

if ($title === '' && $notes === '' && count($images) === 0) {
  http_response_code(400);
  echo json_encode([
    'ok' => false,
    'error' => 'กรุณากรอกชื่อกิจกรรม ข้อความสั้น ๆ หรืออัปโหลดรูปภาพอย่างน้อย 1 อย่างก่อนให้ AI ช่วยร่าง',
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$systemText = "You are a bilingual Scout communications assistant for Scouts Go Solar Thailand (WOSM Earth Tribe Initiative, SDG 7 Affordable and Clean Energy & SDG 13 Climate Action). "
  . "Write concise, inspiring, accurate activity summaries based ONLY on the provided metadata, notes, and uploaded activity photos. "
  . "NEVER invent participant counts, school names, dates, or measurement numbers that were not provided. "
  . "Return strictly JSON with keys: titleTh, titleEn, descriptionTh (2-4 crisp Thai sentences), descriptionEn (2-4 crisp English sentences matching the Thai version).";

$promptLines = [
  "Activity Title: " . ($title !== '' ? $title : '(derive from photos/notes)'),
  "WOSM Module: " . ($moduleLabel !== '' ? $moduleLabel : 'Scouts Go Solar'),
  "Date: " . ($activityDate !== '' ? $activityDate : 'Not specified'),
  "Scout Unit / School: " . ($scoutUnit !== '' ? $scoutUnit : 'Not specified'),
  "Province: " . ($province !== '' ? $province : 'Thailand'),
  "Draft Notes / Keywords: " . ($notes !== '' ? $notes : '(none — summarize accurately from title & photos)'),
];

$parts = [
  ['text' => implode("\n", $promptLines)],
];

foreach ($images as $dataUrl) {
  if (!is_string($dataUrl)) continue;
  if (preg_match('/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i', $dataUrl, $m)) {
    $parts[] = [
      'inline_data' => [
        'mime_type' => strtolower($m[1]),
        'data' => $m[2],
      ],
    ];
  }
}

$payload = [
  'system_instruction' => [
    'parts' => [['text' => $systemText]],
  ],
  'contents' => [
    ['role' => 'user', 'parts' => $parts],
  ],
  'generationConfig' => [
    'temperature' => 0.4,
    'responseMimeType' => 'application/json',
  ],
];

$endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=' . urlencode($GEMINI_API_KEY);
$ch = curl_init($endpoint);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
  CURLOPT_TIMEOUT => 25,
]);
$resp = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($resp === false || $httpCode >= 400) {
  http_response_code(502);
  $detail = $curlErr ?: $resp;
  echo json_encode([
    'ok' => false,
    'error' => 'เรียก Gemini API ไม่สำเร็จ (' . $httpCode . ')',
    'detail' => mb_substr((string)$detail, 0, 300),
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$decoded = json_decode($resp, true);
$textOut = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? '';
$draft = json_decode($textOut, true);
if (!is_array($draft)) {
  http_response_code(502);
  echo json_encode([
    'ok' => false,
    'error' => 'AI ตอบกลับในรูปแบบที่ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง',
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

echo json_encode([
  'ok' => true,
  'draft' => [
    'titleTh' => trim((string)($draft['titleTh'] ?? '')),
    'titleEn' => trim((string)($draft['titleEn'] ?? '')),
    'descriptionTh' => trim((string)($draft['descriptionTh'] ?? '')),
    'descriptionEn' => trim((string)($draft['descriptionEn'] ?? '')),
  ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

function scanMediaDir($relDir, $allowedExts) {
  $baseDir = __DIR__ . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relDir);
  if (!is_dir($baseDir)) {
    return [];
  }
  $items = [];
  $files = @scandir($baseDir);
  if (!is_array($files)) {
    return [];
  }
  foreach ($files as $file) {
    if ($file === '.' || $file === '..') continue;
    $full = $baseDir . DIRECTORY_SEPARATOR . $file;
    if (!is_file($full)) continue;
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExts, true)) continue;
    $items[] = [
      'name' => $file,
      'path' => $relDir . '/' . $file,
      'size' => @filesize($full) ?: 0,
      'mtime' => @filemtime($full) ?: 0,
    ];
  }
  usort($items, function($a, $b) {
    return $b['mtime'] <=> $a['mtime'];
  });
  return $items;
}

echo json_encode([
  'ok' => true,
  'newsletters' => scanMediaDir('assets/newsletters', ['pdf']),
  'songs' => scanMediaDir('songs', ['mp3', 'm4a', 'wav', 'ogg']),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

<?php
// Direct test script - bypass Laravel routing cache
require __DIR__ . '/vendor/autoload.php';

$app = require_once __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

// Force clear opcache
if (function_exists('opcache_reset')) {
    opcache_reset();
    echo "Opcache cleared\n";
}

// Run sync
$controller = new App\Http\Controllers\SyncController();
$response = $controller->syncEmployeesFromHR4();
echo $response->getContent();

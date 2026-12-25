<?php

// The demo store's clock for the pictures: ahead of the real one by the seconds that shots.mjs says.
$later = (int) ($_SERVER['HTTP_X_SHOTS_LATER'] ?? getenv('SHOTS_LATER'));
if ($later > 0 && is_file('vendor/autoload.php')) {
    require_once 'vendor/autoload.php';
    // Carbon hands over the UTC time under the name of the asked-for zone, so only the zone is taken from it.
    Carbon\Carbon::setTestNow(fn ($now) => Carbon\Carbon::instance(new DateTimeImmutable('now', $now->getTimezone()))->addSeconds($later));
}

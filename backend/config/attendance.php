<?php

return [
    // Teachers may record or change attendance for today and this many previous days
    'edit_window_days' => (int) env('ATTENDANCE_EDIT_DAYS', 7),
];

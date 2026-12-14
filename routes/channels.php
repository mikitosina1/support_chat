<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Gate;
use Modules\SupportChat\App\Models\ChatRoom;

Broadcast::channel('chat.room.{roomId}', static function ($user, $roomId) {
    $room = ChatRoom::find($roomId);

    return $room !== null && Gate::forUser($user)->allows('view', $room);
});

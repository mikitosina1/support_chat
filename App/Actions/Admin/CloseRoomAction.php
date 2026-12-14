<?php

namespace Modules\SupportChat\App\Actions\Admin;

use Illuminate\Validation\ValidationException;
use Modules\SupportChat\App\Events\RoomClosed;
use Modules\SupportChat\App\Models\ChatRoom;
use Modules\SupportChat\App\Repositories\ChatRoomRepository;

readonly class CloseRoomAction
{
    public function __construct(
        private ChatRoomRepository $rooms,
    ) {}

    public function execute(ChatRoom $room): ChatRoom
    {
        if (! $room->hasUserMessage()) {
            throw ValidationException::withMessages([
                'room' => __('supportchat::chat_lang.close_requires_question'),
            ]);
        }

        $room = $this->rooms->close($room);

        RoomClosed::dispatch($room);

        return $room;
    }
}

<?php

namespace Modules\SupportChat\App\Actions\User;

use App\Models\User;
use Illuminate\Validation\ValidationException;
use Modules\SupportChat\App\Events\RoomResolved;
use Modules\SupportChat\App\Models\ChatRoom;
use Modules\SupportChat\App\Repositories\ChatRoomRepository;

readonly class ResolveRoomAction
{
    public function __construct(
        private ChatRoomRepository $rooms,
    ) {}

    public function execute(
        ChatRoom $room, User $user
    ): ChatRoom {
        if (! $room->hasUserMessage() || ! $room->hasSupportReply()) {
            throw ValidationException::withMessages([
                'room' => __('supportchat::chat_lang.resolve_requires_reply'),
            ]);
        }

        $room = $this->rooms->resolve($room, $user);

        RoomResolved::dispatch($room);

        return $room;
    }
}

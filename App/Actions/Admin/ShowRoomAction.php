<?php

namespace Modules\SupportChat\App\Actions\Admin;

use Modules\SupportChat\App\Models\ChatRoom;
use Modules\SupportChat\App\Repositories\ChatRoomRepository;

readonly class ShowRoomAction
{
    public function __construct(
        private ChatRoomRepository $rooms,
    ) {}

    public function execute(ChatRoom $room): ChatRoom
    {
        return $this->rooms->findForAdminOrFail($room->id);
    }
}

<?php

namespace Modules\SupportChat\App\Actions\Admin;

use Illuminate\Support\Collection;
use Modules\SupportChat\App\Repositories\ChatRoomRepository;

readonly class ListRoomsAction
{
    public function __construct(
        private ChatRoomRepository $rooms,
    ) {
    }

    public function execute(): Collection
    {
        return $this->rooms->allForAdmin();
    }
}

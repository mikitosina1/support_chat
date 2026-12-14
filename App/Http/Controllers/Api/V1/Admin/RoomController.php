<?php

namespace Modules\SupportChat\App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Modules\SupportChat\App\Actions\Admin\CloseRoomAction;
use Modules\SupportChat\App\Actions\Admin\ListRoomsAction;
use Modules\SupportChat\App\Actions\Admin\ShowRoomAction;
use Modules\SupportChat\App\Http\Resources\AdminChatRoomResource;
use Modules\SupportChat\App\Models\ChatRoom;

class RoomController extends Controller
{
    public function index(ListRoomsAction $action): AnonymousResourceCollection
    {
        $this->authorize('viewAny', ChatRoom::class);

        return AdminChatRoomResource::collection(
            $action->execute()
        );
    }

    public function show(ChatRoom $room, ShowRoomAction $action): AdminChatRoomResource
    {
        $this->authorize('view', $room);

        return new AdminChatRoomResource(
            $action->execute($room)
        );
    }

    public function close(ChatRoom $room, CloseRoomAction $action): AdminChatRoomResource
    {
        $this->authorize('close', $room);

        $closedRoom = $action->execute($room)->load([
            'users:id,name,lastname,email,profile_photo',
            'messages:id,chat_room_id,user_id,message,status,created_at',
        ]);

        return new AdminChatRoomResource(
            $closedRoom
        );
    }
}

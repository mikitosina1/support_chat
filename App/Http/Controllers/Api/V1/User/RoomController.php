<?php

namespace Modules\SupportChat\App\Http\Controllers\Api\V1\User;

use App\Http\Controllers\Controller;
use Modules\SupportChat\App\Actions\User\CreateRoomAction;
use Modules\SupportChat\App\Actions\User\GetCurrentRoomAction;
use Modules\SupportChat\App\Actions\User\ResolveRoomAction;
use Modules\SupportChat\App\Http\Requests\StoreRoomRequest;
use Modules\SupportChat\App\Http\Resources\ChatRoomResource;
use Modules\SupportChat\App\Models\ChatRoom;
use Illuminate\Http\JsonResponse;

class RoomController extends Controller
{
    /**
     * Return the user's current open room without creating one as a side effect.
     */
    public function current(
        GetCurrentRoomAction $action,
    ): ChatRoomResource|JsonResponse {
        $this->authorize('viewAny', ChatRoom::class);

        $user = auth()->user();
        $room = $action->execute($user);

        if ($room === null) {
            return response()->json(['data' => null]);
        }

        $this->authorize('view', $room);

        return new ChatRoomResource(
            $room
        );
    }

    /**
     * @param  StoreRoomRequest  $request
     * @param  CreateRoomAction  $action
     *
     * @return ChatRoomResource
     */
    public function store(
        StoreRoomRequest $request,
        CreateRoomAction $action,
    ): ChatRoomResource {
        $this->authorize('create', ChatRoom::class);

        return new ChatRoomResource(
            $action->execute($request->toData(), auth()->user())
        );
    }

    /**
     * @param  ChatRoom  $room
     * @param  ResolveRoomAction  $action
     *
     * @return ChatRoomResource
     */
    public function resolve(
        ChatRoom $room,
        ResolveRoomAction $action
    ): ChatRoomResource {
        $this->authorize('resolve', $room);

        return new ChatRoomResource(
            $action->execute($room, auth()->user())
        );
    }
}

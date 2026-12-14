<?php

namespace Modules\SupportChat\Tests\Feature\Api\V1\User;

use Modules\SupportChat\Tests\Feature\Api\V1\SupportChatTestCase;

class RoomControllerTest extends SupportChatTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAsUser();
    }

    public function test_user_get_current_room(): void
    {
        $room = $this->createChatRoom(auth()->user());
        $response = $this->getJson(self::BASE_URL.'/rooms/current');

        $response->assertOk()
            ->assertJsonPath('data.id', $room->id)
            ->assertJsonPath('data.name', $room->name)
            ->assertJsonPath('data.status', $room->status->value);
    }

    public function test_current_room_is_null_when_user_has_not_started_a_conversation(): void
    {
        $response = $this->getJson(self::BASE_URL.'/rooms/current');

        $response->assertOk()
            ->assertJsonPath('data', null);

        $this->assertDatabaseCount('chat_rooms', 0);
    }

    public function test_user_store_room(): void
    {
        $data = [
            'name' => 'Test Room',
        ];

        $response = $this->postJson(self::BASE_URL.'/rooms', $data);

        $response->assertCreated()
            ->assertJsonPath('data.name', $data['name']);

        $this->assertDatabaseHas('chat_rooms', $data);
    }

    public function test_user_can_resolve_room(): void
    {
        $user = auth()->user();
        $room = $this->createChatRoom($user);
        $this->createChatMessage($room->id, $user->id);
        $admin = $this->createAdmin();
        $this->createChatMessage($room->id, $admin->id);

        $response = $this->patchJson(self::BASE_URL."/rooms/{$room->id}/resolve");

        $response->assertOk()
            ->assertJsonPath('data.name', $room->name)
            ->assertJsonPath('data.status', 'resolved');
    }

    public function test_user_cannot_resolve_room_before_sending_a_message(): void
    {
        $room = $this->createChatRoom(auth()->user());

        $response = $this->patchJson(self::BASE_URL."/rooms/{$room->id}/resolve");

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('room');

        $this->assertDatabaseHas('chat_rooms', [
            'id' => $room->id,
            'status' => 'open',
        ]);
    }

    public function test_user_cannot_resolve_room_before_support_replies(): void
    {
        $user = auth()->user();
        $room = $this->createChatRoom($user);
        $this->createChatMessage($room->id, $user->id);

        $response = $this->patchJson(self::BASE_URL."/rooms/{$room->id}/resolve");

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('room');

        $this->assertDatabaseHas('chat_rooms', [
            'id' => $room->id,
            'status' => 'open',
        ]);
    }
}

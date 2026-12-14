<?php

namespace Modules\SupportChat\Tests\Feature\Api\V1\Admin;

use Modules\SupportChat\Tests\Feature\Api\V1\SupportChatTestCase;

class RoomControllerTest extends SupportChatTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAsAdmin();
    }

    public function test_admin_can_get_rooms_list(): void
    {
        $user = $this->actingAsUser();
        $room = $this->createChatRoom($user);
        $message = $this->createChatMessage($room->id, $user->id);

        $user2 = $this->createUser();
        $room2 = $this->createChatRoom($user2);
        $this->createChatMessage($room2->id, $user2->id);

        $user3 = $this->createUser();
        $this->createChatRoom($user3); // Empty rooms are not support requests yet.

        $this->actingAsAdmin();

        $response = $this->getJson(self::ADMIN_BASE_URL.'/rooms');

        $response->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'reference',
                        'name',
                        'subject',
                        'customer',
                        'status',
                        'created_at',
                        'updated_at',
                        'has_user_message',
                    ],
                ],
            ]);

        $listedRoom = collect($response->json('data'))->firstWhere('id', $room->id);
        $this->assertNotNull($listedRoom);
        $this->assertSame($message->message, $listedRoom['subject']);
        $this->assertSame($user->email, $listedRoom['customer']['email']);
        $this->assertMatchesRegularExpression('/^SC-[0-9A-HJKMNP-TV-Z]{26}$/', $listedRoom['reference']);
    }

    public function test_admin_can_get_data_of_any_room(): void
    {
        $user = $this->actingAsUser();
        $room = $this->createChatRoom($user);

        $this->actingAsAdmin();
        $response = $this->getJson(self::ADMIN_BASE_URL."/rooms/{$room->id}");

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'reference',
                    'name',
                    'subject',
                    'customer',
                    'status',
                    'created_at',
                    'updated_at',
                    'has_user_message',
                ],
            ]);

        $response->assertJsonPath('data.customer.email', $user->email)
            ->assertJsonPath('data.subject', null)
            ->assertJsonPath('data.has_user_message', false);
    }

    public function test_admin_can_close_room(): void
    {
        $user = $this->actingAsUser();
        $room = $this->createChatRoom($user);
        $message = $this->createChatMessage($room->id, $user->id);

        $this->actingAsAdmin();
        $response = $this->patchJson(self::ADMIN_BASE_URL."/rooms/{$room->id}/close");

        $response->assertOk()
            ->assertJsonPath('data.status', 'closed')
            ->assertJsonPath('data.subject', $message->message)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'reference',
                    'name',
                    'subject',
                    'customer',
                    'status',
                    'created_at',
                    'updated_at',
                    'has_user_message',
                ],
            ]);
    }

    public function test_admin_cannot_close_room_before_user_sends_a_message(): void
    {
        $user = $this->actingAsUser();
        $room = $this->createChatRoom($user);

        $this->actingAsAdmin();
        $response = $this->patchJson(self::ADMIN_BASE_URL."/rooms/{$room->id}/close");

        $response->assertUnprocessable()
            ->assertJsonValidationErrors('room');

        $this->assertDatabaseHas('chat_rooms', [
            'id' => $room->id,
            'status' => 'open',
        ]);
    }
}

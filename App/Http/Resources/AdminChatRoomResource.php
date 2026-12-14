<?php

namespace Modules\SupportChat\App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Modules\SupportChat\App\Models\ChatRoom;

/** 
 * @mixin ChatRoom 
 */
class AdminChatRoomResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $participantIds = $this->whenLoaded('users', fn () => $this->users->modelKeys());

        return [
            'id' => $this->id,
            'reference' => 'SC-'.$this->public_reference,
            'name' => $this->name,
            'subject' => $this->whenLoaded('messages', function () use ($participantIds): ?string {
                if (! is_array($participantIds)) {
                    return null;
                }

                return $this->messages
                    ->sortBy('id')
                    ->first(fn ($message): bool => in_array($message->user_id, $participantIds, true))
                    ?->message;
            }),
            'customer' => $this->whenLoaded('users', function (): ?array {
                $customer = $this->users->first();

                if (! $customer) {
                    return null;
                }

                return [
                    'name' => $customer->name,
                    'lastname' => $customer->lastname,
                    'email' => $customer->email,
                    'profile_photo' => $customer->profile_photo,
                ];
            }),
            'status' => $this->status,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'has_user_message' => $this->whenLoaded('messages', function () use ($participantIds): bool {
                if (! is_array($participantIds)) {
                    return false;
                }

                return $this->messages->contains(
                    fn ($message): bool => in_array($message->user_id, $participantIds, true)
                );
            }),
        ];
    }
}

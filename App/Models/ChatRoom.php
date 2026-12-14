<?php

namespace Modules\SupportChat\App\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;
use Modules\SupportChat\App\Enums\ChatRoomStatus;
use Modules\SupportChat\Database\factories\ChatRoomFactory;

/**
 * Class ChatRoom
 *
 * Main chat room class definition
 *
 * @property int $id basic user id
 * @property string $public_reference opaque public ticket reference
 * @property string $name chat room title
 * @property ChatRoomStatus $status chat room status
 * @property Carbon $created_at when created
 * @property Carbon $updated_at when created
 */
class ChatRoom extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'status',
    ];

    protected $casts = [
        'status' => ChatRoomStatus::class,
    ];

    protected static function booted(): void
    {
        static::creating(static function (ChatRoom $room): void {
            $room->public_reference ??= (string) Str::ulid();
        });
    }

    /**
     * Redefinition for class factory
     *
     * @return ChatRoomFactory
     */
    protected static function newFactory(): ChatRoomFactory
    {
        return ChatRoomFactory::new();
    }

    public function messages(): HasMany
    {
        return $this->hasMany(ChatMessage::class);
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'chat_room_users')
            ->withTimestamps();
    }

    public function isOpen(): bool
    {
        return $this->status === ChatRoomStatus::Open;
    }

    public function isResolved(): bool
    {
        return $this->status === ChatRoomStatus::Resolved;
    }

    public function isClosed(): bool
    {
        return $this->status === ChatRoomStatus::Closed;
    }

    public function hasUserMessage(): bool
    {
        return $this->messages()
            ->whereIn('user_id', $this->users()->select('users.id'))
            ->exists();
    }

    public function hasSupportReply(): bool
    {
        return $this->messages()
            ->whereNotIn('user_id', $this->users()->select('users.id'))
            ->exists();
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('chat_rooms', static function (Blueprint $table): void {
            $table->string('public_reference', 26)->nullable()->unique();
        });

        DB::table('chat_rooms')
            ->select('id')
            ->whereNull('public_reference')
            ->orderBy('id')
            ->chunkById(100, function ($rooms): void {
                foreach ($rooms as $room) {
                    DB::table('chat_rooms')
                        ->where('id', $room->id)
                        ->update(['public_reference' => (string) Str::ulid()]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('chat_rooms', function (Blueprint $table): void {
            $table->dropUnique(['public_reference']);
            $table->dropColumn('public_reference');
        });
    }
};

<?php

namespace Modules\SupportChat\App\Data;

readonly class StoreMessageData
{
    public function __construct(
        public string $message,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            message: $data['message'],
        );
    }
}

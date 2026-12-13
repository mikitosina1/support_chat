<?php

namespace Modules\SupportChat\App\Data;

readonly class MessageIndexData
{
    public function __construct(
        public int $afterId = 0,
        public int $limit = 50,
    ) {
    }

    public static function fromArray(array $data): self
    {
        return new self(
            afterId: (int)($data['after_id'] ?? 0),
            limit: min((int)($data['limit'] ?? 50), 100),
        );
    }
}

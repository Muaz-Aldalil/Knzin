<?php

declare(strict_types=1);

namespace App\Exceptions;

use RuntimeException;

class AlreadyEntitledException extends RuntimeException
{
    public string $messageEn;

    public function __construct(
        string $message = 'أنت تمتلك هذه الدورة أو هذا الجزء بالفعل ولا داعي لإعادة الشراء.',
        string $messageEn = 'You already own this course or lesson part.'
    ) {
        parent::__construct($message);
        $this->messageEn = $messageEn;
    }
}

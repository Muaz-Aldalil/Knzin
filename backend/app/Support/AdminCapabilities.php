<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\User;

class AdminCapabilities
{
    public const PROTECTED_OWNER_EMAIL = 'muazaldalil@gmail.com';

    public const MANAGE_ADMIN_CAPABILITIES = 'manage_admin_capabilities';
    public const MANAGE_PLATFORM_SETTINGS = 'manage_platform_settings';
    public const MANAGE_PAYMENT_GATEWAY = 'manage_payment_gateway';
    public const ADJUDICATE_AFFILIATE_COPRIZE = 'adjudicate_affiliate_coprize';
    public const ISSUE_KYC_APPROVAL = 'issue_kyc_approval';
    public const ISSUE_DRAW_AUDIT_APPROVAL = 'issue_draw_audit_approval';
    public const SETTLE_AFFILIATE_PAYOUT = 'settle_affiliate_payout';

    /**
     * Standard capabilities delegable by any administrator holding manage_admin_capabilities.
     */
    public const DELEGABLE = [
        self::MANAGE_ADMIN_CAPABILITIES,
        self::MANAGE_PLATFORM_SETTINGS,
        self::ADJUDICATE_AFFILIATE_COPRIZE,
        self::ISSUE_KYC_APPROVAL,
        self::ISSUE_DRAW_AUDIT_APPROVAL,
        self::SETTLE_AFFILIATE_PAYOUT,
    ];

    /**
     * Sovereign capabilities that may ONLY be granted or revoked by the Protected Owner.
     */
    public const OWNER_ONLY = [
        self::MANAGE_PAYMENT_GATEWAY,
    ];

    public const ALL = [
        self::MANAGE_ADMIN_CAPABILITIES,
        self::MANAGE_PLATFORM_SETTINGS,
        self::MANAGE_PAYMENT_GATEWAY,
        self::ADJUDICATE_AFFILIATE_COPRIZE,
        self::ISSUE_KYC_APPROVAL,
        self::ISSUE_DRAW_AUDIT_APPROVAL,
        self::SETTLE_AFFILIATE_PAYOUT,
    ];

    /**
     * Determine whether a capability may only be granted or revoked by the Protected Owner.
     */
    public static function isOwnerOnlyCapability(string $capability): bool
    {
        return in_array($capability, self::OWNER_ONLY, true);
    }

    /**
     * Determines whether the given email address belongs to the permanently protected system owner.
     */
    public static function isProtectedOwnerEmail(?string $email): bool
    {
        if ($email === null || $email === '') {
            return false;
        }

        return strtolower(trim($email)) === self::PROTECTED_OWNER_EMAIL;
    }

    /**
     * Determines whether the given administrator is authorized to view full recipient financial details.
     * Only holders of settle_affiliate_payout are entitled to see unmasked recipient details.
     */
    public static function canViewRecipientDetails(?User $user): bool
    {
        if (!$user) {
            return false;
        }

        return $user->hasCapability(self::SETTLE_AFFILIATE_PAYOUT);
    }
}

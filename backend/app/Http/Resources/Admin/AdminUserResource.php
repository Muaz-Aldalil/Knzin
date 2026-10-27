<?php

declare(strict_types=1);

namespace App\Http\Resources\Admin;

use App\Support\AdminCapabilities;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isProtectedOwner = method_exists($this->resource, 'isProtectedOwner')
            ? $this->resource->isProtectedOwner()
            : AdminCapabilities::isProtectedOwnerEmail($this->email);

        $activeCapabilities = $isProtectedOwner
            ? AdminCapabilities::ALL
            : ($this->adminCapabilities
                ? $this->adminCapabilities->where('status', 'active')->pluck('capability')->values()->all()
                : []);

        $questionsCount = (int) ($this->admin_security_questions_count ?? $this->resource->adminSecurityQuestions()->count());
        $isAdmin = $isProtectedOwner || count($activeCapabilities) > 0;

        return [
            'id' => $this->id,
            'email' => $this->email,
            'display_name' => $this->display_name,
            'learner_code' => $this->learner_code,
            'auth_provider' => $this->auth_provider,
            'status' => $this->status,
            'is_protected_owner' => $isProtectedOwner,
            'is_verified' => method_exists($this->resource, 'isVerified') ? $this->resource->isVerified() : !is_null($this->email_verified_at),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'orders_count' => $this->orders_count ?? 0,
            'security_questions_count' => $questionsCount,
            'has_security_questions' => $questionsCount >= 3,
            'can_remake_security_questions' => $isAdmin,
            'active_capabilities' => $activeCapabilities,
            'capabilities' => $activeCapabilities,
            'is_influencer' => (bool) ($this->is_influencer ?? false),
            'can_explore_all_courses' => method_exists($this->resource, 'canExploreAllCourses')
                ? $this->resource->canExploreAllCourses()
                : ($isAdmin || (bool) ($this->is_influencer ?? false)),
            'custom_commission_rate_bps' => $this->custom_commission_rate_bps,
            'locked_commission_rate_bps' => $this->locked_commission_rate_bps,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}

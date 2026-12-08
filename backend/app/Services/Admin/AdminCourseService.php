<?php

declare(strict_types=1);

namespace App\Services\Admin;

use App\Models\Course;
use App\Models\CourseEntitlement;
use App\Models\CoursePart;
use App\Models\LessonProgress;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\User;
use App\Notifications\AdminCourseActivityNotification;
use App\Notifications\CourseContentUpdatedNotification;
use App\Notifications\NewCourseNotification;
use App\Support\AdminCapabilities;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Ramsey\Uuid\Uuid;

class AdminCourseService
{
    public function __construct(
        protected AdminAuditWriter $auditWriter
    ) {
    }

    /**
     * Create a new course inside an active transaction with audit logging.
     */
    public function createCourse(array $data, User $actor, AdminAuditContext $auditContext): Course
    {
        return DB::transaction(function () use ($data, $actor, $auditContext) {
            $slug = !empty($data['slug'])
                ? Str::slug($data['slug'])
                : Str::slug($data['title_en'] ?? $data['title_ar'] ?? Str::random(8));

            // Ensure slug uniqueness
            $baseSlug = $slug;
            $counter = 1;
            while (Course::where('slug', $slug)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }

            [$normalizedCategories, $categoryAr, $categoryEn] = $this->resolveCategoriesForWrite($data);
            $this->syncFiltersIntoCmsRegistry($normalizedCategories, $actor);

            $bundlePriceCents = (int) ($data['bundle_price_cents'] ?? 1000);
            $salesBaseCount = array_key_exists('sales_base_count', $data) && $data['sales_base_count'] !== null
                ? max(0, (int) $data['sales_base_count'])
                : Course::DEFAULT_SALES_BASE_COUNT;
            $defaultSortOrder = $bundlePriceCents === 0
                ? 0
                : ((int) Course::max('sort_order') + 1);

            $course = Course::create([
                'slug' => $slug,
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'] ?? $data['title_ar'],
                'category_ar' => $categoryAr,
                'category_en' => $categoryEn,
                'categories' => $normalizedCategories,
                'description_ar' => $data['description_ar'],
                'description_en' => $data['description_en'] ?? $data['description_ar'],
                'cover_image_url' => $data['cover_image_url'] ?? '',
                'bundle_price_cents' => $bundlePriceCents,
                'bundle_promotional_tickets' => (int) ($data['bundle_promotional_tickets'] ?? 15),
                'sales_base_count' => $salesBaseCount,
                'compare_at_price_cents' => max(0, (int) ($data['compare_at_price_cents'] ?? 0)),
                'display_price_label' => $data['display_price_label'] ?? $this->formatIqdPrice($bundlePriceCents),
                'sort_order' => isset($data['sort_order']) ? max(0, (int) $data['sort_order']) : $defaultSortOrder,
                'is_active' => $data['is_active'] ?? true,
                'outcomes' => $data['outcomes'] ?? null,
                'section_settings' => isset($data['section_settings'])
                    ? $this->normalizeCourseSectionSettings($data['section_settings'])
                    : null,
                'curriculum_summary_ar' => $data['curriculum_summary_ar'] ?? null,
                'curriculum_summary_en' => $data['curriculum_summary_en'] ?? null,
            ]);

            $this->auditWriter->record(
                context: $auditContext,
                action: 'create_course',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: null,
                afterState: $course->toArray(),
                outcome: 'success',
                reasonCode: 'COURSE_CREATED'
            );

            $this->clearCatalogCache();

            if ($course->is_active) {
                $this->dispatchNewCourseNotifications($course);
            }

            $this->notifyAdminsOfCourseActivity(
                course: $course,
                eventType: 'course_created',
                version: max(1, (int) ($course->content_version ?? 1)),
                actor: $actor,
                context: ['parts_count' => 0],
                includeMyActivity: !$course->is_active
            );

            return $course;
        });
    }

    /**
     * Update an existing course inside an active transaction with audit logging.
     */
    public function updateCourse(Course $course, array $data, User $actor, AdminAuditContext $auditContext): Course
    {
        return DB::transaction(function () use ($course, $data, $actor, $auditContext) {
            $beforeState = $course->toArray();

            $updateFields = [];
            foreach (['title_ar', 'title_en', 'category_ar', 'category_en', 'description_ar', 'description_en', 'cover_image_url', 'is_active', 'outcomes', 'curriculum_summary_ar', 'curriculum_summary_en'] as $field) {
                if (array_key_exists($field, $data)) {
                    $updateFields[$field] = $data[$field];
                }
            }

            if (array_key_exists('section_settings', $data)) {
                $updateFields['section_settings'] = $data['section_settings'] !== null
                    ? $this->normalizeCourseSectionSettings($data['section_settings'], $course->section_settings)
                    : null;
            }

            if (array_key_exists('categories', $data) || array_key_exists('category_ar', $updateFields) || array_key_exists('category_en', $updateFields)) {
                [$normalizedCategories, $catAr, $catEn] = $this->resolveCategoriesForWrite($data, $course);
                $updateFields['categories'] = $normalizedCategories;
                $updateFields['category_ar'] = $catAr;
                $updateFields['category_en'] = $catEn;
                $this->syncFiltersIntoCmsRegistry($normalizedCategories, $actor);
            }

            if (isset($data['slug']) && $data['slug'] !== $course->slug) {
                $newSlug = Str::slug($data['slug']);
                if (Course::where('slug', $newSlug)->where('id', '!=', $course->id)->exists()) {
                    throw new \InvalidArgumentException("Slug '{$newSlug}' is already taken by another course.");
                }
                $updateFields['slug'] = $newSlug;
            }

            if (isset($data['bundle_price_cents'])) {
                $cents = max(0, (int) $data['bundle_price_cents']);
                $updateFields['bundle_price_cents'] = $cents;
                if ($cents === 0 && !isset($data['sort_order'])) {
                    $updateFields['sort_order'] = 0;
                }
                if (!isset($data['display_price_label'])) {
                    $updateFields['display_price_label'] = $this->formatIqdPrice($cents);
                }
            }

            if (isset($data['sort_order'])) {
                $updateFields['sort_order'] = max(0, (int) $data['sort_order']);
            }

            if (isset($data['bundle_promotional_tickets'])) {
                $updateFields['bundle_promotional_tickets'] = max(0, (int) $data['bundle_promotional_tickets']);
            }

            if (array_key_exists('sales_base_count', $data) && $data['sales_base_count'] !== null) {
                $updateFields['sales_base_count'] = max(0, (int) $data['sales_base_count']);
            }

            if (isset($data['display_price_label'])) {
                $updateFields['display_price_label'] = $data['display_price_label'];
            }

            // Optional struck-through "original price": absent key = unchanged, null/0 = cleared (no strike-through).
            if (array_key_exists('compare_at_price_cents', $data)) {
                $updateFields['compare_at_price_cents'] = max(0, (int) ($data['compare_at_price_cents'] ?? 0));
            }

            $course->update($updateFields);

            // Bundle price is authoritative: part prices re-derive inside this same transaction.
            if ($course->wasChanged('bundle_price_cents')) {
                $this->redistributeCoursePricing($course, $auditContext);
            }

            $fresh = $course->fresh();

            $priceChanged = $course->wasChanged([
                'bundle_price_cents',
                'compare_at_price_cents',
                'bundle_promotional_tickets',
            ]);

            $detailsChanged = $course->wasChanged([
                'title_ar',
                'title_en',
                'description_ar',
                'description_en',
                'curriculum_summary_ar',
                'curriculum_summary_en',
                'outcomes',
                'section_settings',
                'cover_image_url',
                'category_ar',
                'category_en',
                'categories',
            ]);

            $hasLearnerChanges = $priceChanged || $detailsChanged;

            $this->auditWriter->record(
                context: $auditContext,
                action: 'update_course',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: $beforeState,
                afterState: $fresh->toArray(),
                outcome: 'success',
                reasonCode: 'COURSE_UPDATED'
            );

            $this->clearCatalogCache($fresh->slug);

            if ($hasLearnerChanges) {
                $changeType = ($priceChanged && $detailsChanged)
                    ? 'price_and_details_updated'
                    : ($priceChanged ? 'price_updated' : 'details_updated');

                $this->notifyEntitledLearners(
                    course: $fresh,
                    changeType: $changeType,
                    changeContext: [
                        'bundle_price_cents' => (int) $fresh->bundle_price_cents,
                        'compare_at_price_cents' => (int) ($fresh->compare_at_price_cents ?? 0),
                        'bundle_promotional_tickets' => (int) $fresh->bundle_promotional_tickets,
                        'parts_count' => $fresh->parts()->count(),
                    ],
                    actor: $actor,
                    notifyAllLearners: true
                );
            }

            return $fresh;
        });
    }

    /**
     * Toggle course active/paused status.
     */
    public function toggleStatus(Course $course, User $actor, AdminAuditContext $auditContext): Course
    {
        return DB::transaction(function () use ($course, $actor, $auditContext) {
            $beforeState = ['is_active' => $course->is_active];
            $course->is_active = !$course->is_active;
            $course->save();

            $this->auditWriter->record(
                context: $auditContext,
                action: 'toggle_course_status',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: $beforeState,
                afterState: ['is_active' => $course->is_active],
                outcome: 'success',
                reasonCode: $course->is_active ? 'COURSE_ACTIVATED' : 'COURSE_PAUSED'
            );

            $this->clearCatalogCache();

            if ($course->is_active) {
                $this->dispatchNewCourseNotifications($course);
                $this->notifyAdminsOfCourseActivity(
                    course: $course,
                    eventType: 'status_changed',
                    version: max(1, (int) ($course->content_version ?? 1)),
                    actor: $actor,
                    context: ['is_active' => true],
                    includeMyActivity: false
                );
            } else {
                $this->notifyEntitledLearners(
                    course: $course,
                    changeType: 'status_changed',
                    changeContext: ['is_active' => false],
                    actor: $actor,
                    notifyAllLearners: false
                );
            }

            return $course;
        });
    }

    /**
     * Safely delete or archive course to protect existing student enrollments.
     */
    public function deleteCourse(Course $course, User $actor, AdminAuditContext $auditContext): array
    {
        return DB::transaction(function () use ($course, $actor, $auditContext) {
            $hasEntitlements = CourseEntitlement::where('course_id', $course->id)->exists();
            $hasOrders = OrderItem::where('course_id', $course->id)->exists();

            if ($hasEntitlements || $hasOrders) {
                // Safeguard: Do not hard delete courses held by active learners
                $course->update(['is_active' => false]);

                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'archive_course',
                    targetType: 'course',
                    targetId: (string) $course->id,
                    beforeState: ['is_active' => true],
                    afterState: ['is_active' => false],
                    outcome: 'success',
                    reasonCode: 'COURSE_ARCHIVED_ACTIVE_STUDENTS'
                );

                $this->clearCatalogCache();
                $freshCourse = $course->fresh();
                if ($freshCourse) {
                    $this->notifyEntitledLearners(
                        course: $freshCourse,
                        changeType: 'status_changed',
                        changeContext: ['is_active' => false, 'action_taken' => 'archived'],
                        actor: $actor,
                        notifyAllLearners: false
                    );
                }

                $isAr = app()->getLocale() === 'ar';
                $messageAr = 'تم إيقاف وأرشفة الدورة بأمان للحفاظ على صلاحيات الطلاب المشتركين وسجل المشتريات.';
                $messageEn = 'Course deactivated and archived to preserve active learner entitlements and purchase history.';

                return [
                    'action_taken' => 'archived',
                    'message' => $isAr ? $messageAr : $messageEn,
                    'message_ar' => $messageAr,
                    'message_en' => $messageEn,
                    'course' => $freshCourse,
                ];
            }

            $before = $course->toArray();
            $courseSnapshot = clone $course;
            $course->parts()->delete();
            $course->delete();

            $this->auditWriter->record(
                context: $auditContext,
                action: 'delete_course',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: $before,
                afterState: null,
                outcome: 'success',
                reasonCode: 'COURSE_HARD_DELETED'
            );

            $this->clearCatalogCache();
            $this->notifyAdminsOfCourseActivity(
                course: $courseSnapshot,
                eventType: 'course_deleted',
                version: max(1, (int) ($before['content_version'] ?? 1)),
                actor: $actor,
                context: ['parts_count' => 0],
                includeMyActivity: false
            );

            $isAr = app()->getLocale() === 'ar';
            $messageAr = 'تم حذف الدورة وجميع أجزائها المسودة نهائياً بنجاح.';
            $messageEn = 'Course and draft parts deleted permanently.';

            return [
                'action_taken' => 'deleted',
                'message' => $isAr ? $messageAr : $messageEn,
                'message_ar' => $messageAr,
                'message_en' => $messageEn,
            ];
        });
    }

    /**
     * Add a modular course part.
     */
    public function addPart(Course $course, array $data, User $actor, AdminAuditContext $auditContext): CoursePart
    {
        return DB::transaction(function () use ($course, $data, $actor, $auditContext) {
            $maxPart = CoursePart::where('course_id', $course->id)->max('part_number') ?? 0;
            $partNumber = isset($data['part_number']) && $data['part_number'] > 0
                ? (int) $data['part_number']
                : ($maxPart + 1);

            // Prices are derived state: seed the schema-required defaults, redistribution
            // overwrites them in the same transaction from the authoritative bundle price.
            $tickets = isset($data['part_promotional_tickets']) ? max(0, (int) $data['part_promotional_tickets']) : 1;

            $part = CoursePart::create([
                'course_id' => $course->id,
                'part_number' => $partNumber,
                'title_ar' => $data['title_ar'],
                'title_en' => $data['title_en'] ?? $data['title_ar'],
                'syllabus_ar' => $data['syllabus_ar'] ?? '',
                'syllabus_en' => $data['syllabus_en'] ?? ($data['syllabus_ar'] ?? ''),
                'part_price_cents' => 0,
                'part_promotional_tickets' => $tickets,
                'display_price_label' => $this->formatIqdPrice(0),
                'resource_types' => $data['resource_types'] ?? ['video', 'pdf'],
                'is_active' => $data['is_active'] ?? true,
                'is_free' => (bool) ($data['is_free'] ?? ($partNumber === 1)),
                'video_url' => $data['video_url'] ?? null,
                'video_orientation' => in_array($data['video_orientation'] ?? 'landscape', ['landscape', 'portrait'], true)
                    ? ($data['video_orientation'] ?? 'landscape')
                    : 'landscape',
                'video_poster_url' => $data['video_poster_url'] ?? null,
                'audio_url' => $data['audio_url'] ?? null,
                'audio_title_ar' => $data['audio_title_ar'] ?? null,
                'audio_title_en' => $data['audio_title_en'] ?? null,
                'pdf_url' => $data['pdf_url'] ?? null,
                'pdf_title_ar' => $data['pdf_title_ar'] ?? null,
                'pdf_title_en' => $data['pdf_title_en'] ?? null,
                'lesson_sections' => isset($data['lesson_sections'])
                    ? $this->normalizePartLessonSections($data['lesson_sections'])
                    : null,
            ]);

            // Part count changed: all prices re-derive from the authoritative bundle price.
            $this->redistributeCoursePricing($course, $auditContext);
            $part = $part->fresh();

            $this->auditWriter->record(
                context: $auditContext,
                action: 'create_course_part',
                targetType: 'course_part',
                targetId: (string) $part->id,
                beforeState: null,
                afterState: $part->toArray(),
                outcome: 'success',
                reasonCode: 'COURSE_PART_CREATED'
            );

            $this->clearCatalogCache();
            $this->notifyEntitledLearners(
                course: $course->fresh() ?? $course,
                changeType: 'part_added',
                changeContext: [
                    'part_id' => $part->id,
                    'part_number' => $part->part_number,
                    'part_title_ar' => $part->title_ar,
                    'part_title_en' => $part->title_en,
                ],
                actor: $actor,
                notifyAllLearners: true
            );

            return $part;
        });
    }

    /**
     * Update a course part with full media and access controls.
     */
    public function updatePart(CoursePart $part, array $data, User $actor, AdminAuditContext $auditContext): CoursePart
    {
        return DB::transaction(function () use ($part, $data, $actor, $auditContext) {
            $beforeState = $part->toArray();

            $updateFields = [];
            foreach ([
                'title_ar', 'title_en', 'syllabus_ar', 'syllabus_en',
                'preview_summary_ar', 'preview_summary_en',
                'resource_types', 'is_active', 'is_free',
                'video_url', 'video_orientation', 'video_poster_url',
                'audio_url', 'audio_title_ar', 'audio_title_en',
                'pdf_url', 'pdf_title_ar', 'pdf_title_en'
            ] as $field) {
                if (array_key_exists($field, $data)) {
                    $updateFields[$field] = $data[$field];
                }
            }

            if (array_key_exists('lesson_sections', $data)) {
                $updateFields['lesson_sections'] = $data['lesson_sections'] !== null
                    ? $this->normalizePartLessonSections($data['lesson_sections'])
                    : null;
            }

            if (isset($data['part_number']) && $data['part_number'] !== $part->part_number) {
                $targetNumber = (int) $data['part_number'];
                // Check if another part has this number
                $existing = CoursePart::where('course_id', $part->course_id)
                    ->where('part_number', $targetNumber)
                    ->where('id', '!=', $part->id)
                    ->first();
                if ($existing) {
                    // Swap part numbers cleanly
                    $existing->part_number = $part->part_number;
                    $existing->save();
                }
                $updateFields['part_number'] = $targetNumber;
            }

            // part_price_cents is not an accepted field here: prices derive exclusively from the bundle price.
            if (isset($data['part_promotional_tickets'])) {
                $updateFields['part_promotional_tickets'] = max(0, (int) $data['part_promotional_tickets']);
            }

            $part->update($updateFields);
            $fresh = $part->fresh();

            $hasLearnerChanges = $part->wasChanged([
                'title_ar', 'title_en', 'syllabus_ar', 'syllabus_en',
                'preview_summary_ar', 'preview_summary_en',
                'resource_types', 'is_active', 'is_free',
                'video_url', 'video_orientation', 'video_poster_url',
                'audio_url', 'audio_title_ar', 'audio_title_en',
                'pdf_url', 'pdf_title_ar', 'pdf_title_en', 'lesson_sections', 'part_number',
                'part_promotional_tickets',
            ]);

            $this->auditWriter->record(
                context: $auditContext,
                action: 'update_course_part',
                targetType: 'course_part',
                targetId: (string) $part->id,
                beforeState: $beforeState,
                afterState: $fresh->toArray(),
                outcome: 'success',
                reasonCode: 'COURSE_PART_UPDATED'
            );

            $this->clearCatalogCache();

            if ($hasLearnerChanges) {
                $parentCourse = Course::find($part->course_id);
                if ($parentCourse) {
                    $this->notifyEntitledLearners(
                        course: $parentCourse,
                        changeType: 'part_updated',
                        changeContext: [
                            'part_id' => $fresh->id,
                            'part_number' => $fresh->part_number,
                            'part_title_ar' => $fresh->title_ar,
                            'part_title_en' => $fresh->title_en,
                        ],
                        actor: $actor,
                        notifyAllLearners: true
                    );
                }
            }

            return $fresh;
        });
    }

    /**
     * Safely delete or deactivate course part to protect existing student progress.
     */
    public function deletePart(CoursePart $part, User $actor, AdminAuditContext $auditContext, bool $force = false): array
    {
        return DB::transaction(function () use ($part, $actor, $auditContext, $force) {
            $hasSpecificOrders = OrderItem::where('course_part_id', $part->id)->exists();
            $hasProgress = LessonProgress::where('course_part_id', $part->id)->exists();
            $hasSpecificEntitlements = CourseEntitlement::where('course_part_id', $part->id)->exists();
            $hasBundleEntitlements = CourseEntitlement::where('course_id', $part->course_id)
                ->whereNull('course_part_id')
                ->where('status', 'active')
                ->exists();

            $courseId = $part->course_id;
            $partTitleAr = $part->title_ar;
            $partTitleEn = $part->title_en;

            // If active learner progress or purchase exists, and part is currently active and not forced, archive it
            if (!$force && $part->is_active && ($hasSpecificOrders || $hasProgress || $hasSpecificEntitlements || $hasBundleEntitlements)) {
                $part->update(['is_active' => false]);

                $this->auditWriter->record(
                    context: $auditContext,
                    action: 'archive_course_part',
                    targetType: 'course_part',
                    targetId: (string) $part->id,
                    beforeState: ['is_active' => true],
                    afterState: ['is_active' => false],
                    outcome: 'success',
                    reasonCode: 'PART_ARCHIVED_ACTIVE_STUDENTS'
                );

                $parentCourse = Course::find($courseId);
                if ($parentCourse) {
                    $this->notifyEntitledLearners(
                        course: $parentCourse,
                        changeType: 'part_deleted',
                        changeContext: [
                            'part_id' => $part->id,
                            'part_title_ar' => $partTitleAr,
                            'part_title_en' => $partTitleEn,
                            'action_taken' => 'archived',
                        ],
                        actor: $actor,
                        notifyAllLearners: true
                    );
                }

                $this->clearCatalogCache();

                $isAr = app()->getLocale() === 'ar';
                $messageAr = 'تم إيقاف وأرشفة الجزء التدريبي لحماية تقدم الطلاب وصلاحياتهم الحالية.';
                $messageEn = 'Part deactivated and archived to protect existing learner progress and entitlements.';

                return [
                    'action_taken' => 'archived',
                    'message' => $isAr ? $messageAr : $messageEn,
                    'message_ar' => $messageAr,
                    'message_en' => $messageEn,
                    'part' => $part->fresh(),
                ];
            }

            $before = $part->toArray();
            $course = Course::find($courseId);
            $part->delete();

            // Row count changed: remaining part prices re-derive from the authoritative bundle price.
            if ($course) {
                $this->redistributeCoursePricing($course, $auditContext);
                $this->notifyEntitledLearners(
                    course: $course->fresh() ?? $course,
                    changeType: 'part_deleted',
                    changeContext: [
                        'part_id' => $before['id'] ?? null,
                        'part_title_ar' => $partTitleAr,
                        'part_title_en' => $partTitleEn,
                        'action_taken' => 'deleted',
                    ],
                    actor: $actor,
                    notifyAllLearners: true
                );
            }

            $this->auditWriter->record(
                context: $auditContext,
                action: 'delete_course_part',
                targetType: 'course_part',
                targetId: (string) $part->id,
                beforeState: $before,
                afterState: null,
                outcome: 'success',
                reasonCode: 'PART_HARD_DELETED'
            );

            $this->clearCatalogCache();

            $isAr = app()->getLocale() === 'ar';
            $messageAr = 'تم حذف الجزء التدريبي نهائياً بنجاح.';
            $messageEn = 'Training part deleted permanently.';

            return [
                'action_taken' => 'deleted',
                'message' => $isAr ? $messageAr : $messageEn,
                'message_ar' => $messageAr,
                'message_en' => $messageEn,
            ];
        });
    }

    /**
     * Restore an archived training part back to active status.
     */
    public function restorePart(CoursePart $part, User $actor, AdminAuditContext $auditContext): CoursePart
    {
        return DB::transaction(function () use ($part, $actor, $auditContext) {
            $part->update(['is_active' => true]);

            $this->auditWriter->record(
                context: $auditContext,
                action: 'restore_course_part',
                targetType: 'course_part',
                targetId: (string) $part->id,
                beforeState: ['is_active' => false],
                afterState: ['is_active' => true],
                outcome: 'success',
                reasonCode: 'PART_RESTORED'
            );

            $this->clearCatalogCache();

            $parentCourse = Course::find($part->course_id);
            if ($parentCourse) {
                $this->notifyEntitledLearners(
                    course: $parentCourse,
                    changeType: 'part_restored',
                    changeContext: [
                        'part_id' => $part->id,
                        'part_title_ar' => $part->title_ar,
                        'part_title_en' => $part->title_en,
                    ],
                    actor: $actor,
                    notifyAllLearners: true
                );
            }

            return $part->fresh();
        });
    }

    /**
     * Reorder parts for a course atomically.
     */
    public function reorderParts(Course $course, array $orderedPartIds, User $actor, AdminAuditContext $auditContext): array
    {
        return DB::transaction(function () use ($course, $orderedPartIds, $actor, $auditContext) {
            $parts = CoursePart::where('course_id', $course->id)->get()->keyBy('id');
            $beforeState = $parts->map(fn ($p) => ['id' => $p->id, 'part_number' => $p->part_number])->toArray();

            // Temporary offset (200..255) to prevent unique constraint conflicts within unsignedTinyInteger
            foreach ($orderedPartIds as $index => $id) {
                if (isset($parts[$id])) {
                    $parts[$id]->part_number = 200 + $index;
                    $parts[$id]->save();
                }
            }

            // Assign final canonical 1-based order
            $afterState = [];
            foreach ($orderedPartIds as $index => $id) {
                if (isset($parts[$id])) {
                    $canonicalNumber = $index + 1;
                    $parts[$id]->part_number = $canonicalNumber;
                    $parts[$id]->save();
                    $afterState[] = ['id' => $id, 'part_number' => $canonicalNumber];
                }
            }

            $this->auditWriter->record(
                context: $auditContext,
                action: 'reorder_course_parts',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: $beforeState,
                afterState: $afterState,
                outcome: 'success',
                reasonCode: 'PARTS_REORDERED'
            );

            $this->clearCatalogCache();

            if (!empty($afterState)) {
                $this->notifyEntitledLearners(
                    course: $course,
                    changeType: 'parts_reordered',
                    changeContext: ['parts_count' => count($afterState)],
                    actor: $actor,
                    notifyAllLearners: true
                );
            }

            return CoursePart::where('course_id', $course->id)->orderBy('part_number', 'asc')->get()->toArray();
        });
    }

    /**
     * Reorder a course in the catalog (top, bottom, up, down, or explicit sort_order),
     * always keeping free courses (bundle_price_cents === 0) pinned at the top.
     */
    public function reorderCourse(Course $course, ?string $direction, ?int $explicitSortOrder, User $actor, AdminAuditContext $auditContext): Course
    {
        return DB::transaction(function () use ($course, $direction, $explicitSortOrder, $actor, $auditContext) {
            $beforeSortOrder = (int) $course->sort_order;

            $isFreeTier = (int) $course->bundle_price_cents === 0;
            $tierCourses = Course::query()
                ->when(
                    $isFreeTier,
                    fn ($q) => $q->where('bundle_price_cents', 0),
                    fn ($q) => $q->where('bundle_price_cents', '>', 0)
                )
                ->orderBy('sort_order', 'asc')
                ->orderBy('sales_base_count', 'desc')
                ->orderBy('created_at', 'asc')
                ->get()
                ->values();

            $ids = $tierCourses->pluck('id')->all();
            $currentIndex = array_search($course->id, $ids, true);

            if ($currentIndex !== false && count($ids) > 1) {
                array_splice($ids, $currentIndex, 1);

                if ($direction === 'top') {
                    array_unshift($ids, $course->id);
                } elseif ($direction === 'bottom') {
                    $ids[] = $course->id;
                } elseif ($direction === 'up') {
                    $newIndex = max(0, $currentIndex - 1);
                    array_splice($ids, $newIndex, 0, [$course->id]);
                } elseif ($direction === 'down') {
                    $newIndex = min(count($ids), $currentIndex + 1);
                    array_splice($ids, $newIndex, 0, [$course->id]);
                } elseif ($explicitSortOrder !== null) {
                    $clampedIndex = max(0, min(count($ids), $explicitSortOrder));
                    array_splice($ids, $clampedIndex, 0, [$course->id]);
                } else {
                    array_splice($ids, $currentIndex, 0, [$course->id]);
                }

                $offset = $isFreeTier ? 0 : 100;
                foreach ($ids as $idx => $id) {
                    Course::where('id', $id)->update(['sort_order' => $offset + $idx]);
                }
            } elseif ($explicitSortOrder !== null) {
                $course->update(['sort_order' => max(0, $explicitSortOrder)]);
            }

            $fresh = $course->fresh();

            $this->auditWriter->record(
                context: $auditContext,
                action: 'reorder_course',
                targetType: 'course',
                targetId: (string) $course->id,
                beforeState: ['sort_order' => $beforeSortOrder],
                afterState: ['sort_order' => (int) $fresh->sort_order, 'direction' => $direction],
                outcome: 'success',
                reasonCode: 'COURSE_REORDERED'
            );

            $this->clearCatalogCache();

            return $fresh;
        });
    }

    /**
     * Re-derive every part price from the authoritative bundle price.
     *
     * All parts participate (active and archived): the purchase path resolves
     * parts without an is_active guard, so archived rows stay chargeable and
     * must never hold a stale price. Surplus cents go to the lowest
     * part_number parts so sum(part_price_cents) === bundle_price_cents.
     */
    public function redistributeCoursePricing(Course $course, ?AdminAuditContext $auditContext = null): int
    {
        $parts = $course->parts()->orderBy('part_number')->get();
        if ($parts->isEmpty()) {
            return 0;
        }

        $bundleCents = max(0, (int) $course->bundle_price_cents);
        $baseCents = intdiv($bundleCents, $parts->count());
        $surplusCents = $bundleCents - ($baseCents * $parts->count());

        $beforePrices = $parts->pluck('part_price_cents', 'id')
            ->map(fn ($cents) => (int) $cents)
            ->all();

        $changedCount = 0;
        foreach ($parts->values() as $index => $part) {
            $derivedCents = $baseCents + ($index < $surplusCents ? 1 : 0);
            if ((int) $part->part_price_cents === $derivedCents) {
                continue;
            }
            $part->update([
                'part_price_cents' => $derivedCents,
                'display_price_label' => $this->formatIqdPrice($derivedCents),
            ]);
            $changedCount++;
        }

        if ($changedCount > 0 && $auditContext !== null) {
            $this->recordPricingRedistributionAudit($course, $auditContext, $bundleCents, $beforePrices);
        }

        return $changedCount;
    }

    /**
     * Audit a redistribution so every money-bearing change stays traceable.
     */
    private function recordPricingRedistributionAudit(
        Course $course,
        AdminAuditContext $auditContext,
        int $bundleCents,
        array $beforePrices
    ): void {
        $this->auditWriter->record(
            context: $auditContext,
            action: 'course_pricing_redistributed',
            targetType: 'course',
            targetId: (string) $course->id,
            beforeState: ['bundle_price_cents' => $bundleCents, 'part_prices' => $beforePrices],
            afterState: [
                'bundle_price_cents' => $bundleCents,
                'part_prices' => $course->parts()->orderBy('part_number')->get()
                    ->pluck('part_price_cents', 'id')->map(fn ($cents) => (int) $cents)->all(),
            ],
            outcome: 'success',
            reasonCode: 'PRICING_REDISTRIBUTED'
        );
    }

    /**
     * Clear public catalog cache so learners see updates immediately.
     */
    protected function clearCatalogCache(?string $slug = null): void
    {
        $this->bumpCatalogCacheVersion($slug);
    }

    /**
     * Bump catalog cache version and trigger non-blocking Next.js Data Cache revalidation.
     */
    public function bumpCatalogCacheVersion(?string $slug = null): void
    {
        \App\Http\Controllers\CatalogController::flushCatalogCache($slug);
    }

    /**
     * Execute post-commit side-effects immediately in tests/CLI, or defer until after the HTTP
     * response has been flushed to the browser in web requests so slow mail transports or bulk
     * notification loops can never freeze an Admin action modal.
     */
    protected function runAfterCommit(callable $callback): void
    {
        DB::afterCommit(function () use ($callback): void {
            if (app()->runningUnitTests() || app()->runningInConsole()) {
                $callback();
                return;
            }

            app()->terminating(function () use ($callback): void {
                try {
                    $callback();
                } catch (\Throwable $e) {
                    Log::warning('Deferred course post-commit notification task failed', [
                        'error' => $e->getMessage(),
                    ]);
                }
            });
        });
    }

    /**
     * Dispatch NewCourseNotification to opted-in active users with batched UUIDv5 idempotency checking
     * and isolated mail transport error handling.
     */
    protected function dispatchNewCourseNotifications(Course $course): void
    {
        $this->runAfterCommit(function () use ($course) {
            User::where('status', 'active')
                ->with('notificationPreferences')
                ->chunkById(250, function ($users) use ($course) {
                    $expectedIds = [];
                    foreach ($users as $u) {
                        $expectedIds[$u->id] = Uuid::uuid5(
                            Uuid::NAMESPACE_OID,
                            "course_pub:{$course->id}:{$u->id}"
                        )->toString();
                    }

                    $existingIds = array_flip(
                        DB::table('notifications')
                            ->whereIn('id', array_values($expectedIds))
                            ->pluck('id')
                            ->all()
                    );

                    foreach ($users as $user) {
                        $notifId = $expectedIds[$user->id];
                        if (!isset($existingIds[$notifId]) && $user->allowsNotificationCategory('course_announcements')) {
                            $this->deliverNotificationSafely(
                                recipient: $user,
                                notification: new NewCourseNotification($course, $user),
                                expectedNotificationId: $notifId
                            );
                        }
                    }
                });
        });
    }

    /**
     * Increment course content version and notify:
     * 1. All involved learners (CourseEntitlement or completed Order) and active platform learners
     *    via CourseContentUpdatedNotification ('database' My Activity + 'mail' email).
     * 2. All active Administrators in BOTH panels:
     *    - My Activity (CourseContentUpdatedNotification, scope=learner, category=course_updates)
     *    - Admin & Sales (AdminCourseActivityNotification, scope=admin, category=admin_ops) + email.
     *
     * @param array<string, mixed> $changeContext
     */
    protected function notifyEntitledLearners(
        Course $course,
        string $changeType = 'content_updated',
        array $changeContext = [],
        ?User $actor = null,
        bool $notifyAllLearners = true
    ): void {
        $course->increment('content_version');
        $freshCourse = $course->fresh() ?? $course;
        $version = (int) $freshCourse->content_version;
        $partsCount = (int) ($changeContext['parts_count'] ?? $freshCourse->parts()->count());
        $enrichedContext = array_merge([
            'parts_count' => $partsCount,
            'bundle_price_cents' => (int) $freshCourse->bundle_price_cents,
            'compare_at_price_cents' => (int) ($freshCourse->compare_at_price_cents ?? 0),
            'bundle_promotional_tickets' => (int) $freshCourse->bundle_promotional_tickets,
        ], $changeContext);

        $this->runAfterCommit(function () use ($freshCourse, $version, $changeType, $enrichedContext, $actor, $notifyAllLearners) {
            // 1. Resolve all learners directly involved in this course (entitled or completed order buyers)
            $entitledUserIds = CourseEntitlement::where('course_id', $freshCourse->id)
                ->where('status', 'active')
                ->pluck('user_id');

            $orderBuyerUserIds = Order::where('status', 'completed')
                ->whereHas('items', fn ($q) => $q->where('course_id', $freshCourse->id))
                ->pluck('user_id');

            $adminUsers = $this->getActiveAdminRecipients($actor);
            $adminUserIds = $adminUsers->pluck('id');

            $involvedIds = $entitledUserIds
                ->merge($orderBuyerUserIds)
                ->merge($adminUserIds)
                ->filter()
                ->unique()
                ->values();

            $involvedLookup = array_flip($involvedIds->all());
            $adminLookup = array_flip($adminUserIds->all());

            $recipientQuery = User::where('status', 'active')->with('notificationPreferences');
            if (!$notifyAllLearners) {
                if ($involvedIds->isEmpty()) {
                    return;
                }
                $recipientQuery->whereIn('id', $involvedIds);
            }

            $recipientQuery->chunkById(250, function ($users) use (
                $freshCourse,
                $version,
                $changeType,
                $enrichedContext,
                $involvedLookup,
                $adminLookup
            ) {
                $expectedIds = [];
                foreach ($users as $u) {
                    $expectedIds[$u->id] = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "admin_update:course:{$freshCourse->id}:v{$version}:{$u->id}"
                    )->toString();
                }

                $existingIds = array_flip(
                    DB::table('notifications')
                        ->whereIn('id', array_values($expectedIds))
                        ->pluck('id')
                        ->all()
                );

                foreach ($users as $user) {
                    $notificationId = $expectedIds[$user->id];
                    if (isset($existingIds[$notificationId])) {
                        continue;
                    }

                    $isAdminRecipient = isset($adminLookup[$user->id]) || $user->isAdmin();
                    $isInvolvedLearner = isset($involvedLookup[$user->id]);

                    if ($isAdminRecipient || $user->allowsNotificationCategory('course_updates')) {
                        $userContext = array_merge($enrichedContext, [
                            'is_enrolled' => $isInvolvedLearner,
                        ]);

                        $this->deliverNotificationSafely(
                            recipient: $user,
                            notification: new CourseContentUpdatedNotification(
                                course: $freshCourse,
                                contentVersion: $version,
                                user: $user,
                                changeType: $changeType,
                                changeContext: $userContext
                            ),
                            expectedNotificationId: $notificationId
                        );
                    }
                }
            });

            // 2. Dispatch operational notification to all active Administrators in Admin & Sales (scope=admin, category=admin_ops)
            $this->dispatchAdminOpsNotifications(
                course: $freshCourse,
                eventType: $changeType,
                version: $version,
                actor: $actor,
                context: $enrichedContext,
                adminUsers: $adminUsers
            );
        });
    }

    /**
     * Notify active Administrators of course lifecycle activity (create, activate/pause, delete).
     *
     * @param array<string, mixed> $context
     */
    protected function notifyAdminsOfCourseActivity(
        Course $course,
        string $eventType,
        int $version,
        ?User $actor = null,
        array $context = [],
        bool $includeMyActivity = true
    ): void {
        $this->runAfterCommit(function () use ($course, $eventType, $version, $actor, $context, $includeMyActivity) {
            $adminUsers = $this->getActiveAdminRecipients($actor);
            if ($adminUsers->isEmpty()) {
                return;
            }

            if ($includeMyActivity) {
                foreach ($adminUsers as $admin) {
                    $myActivityNotifId = Uuid::uuid5(
                        Uuid::NAMESPACE_OID,
                        "admin_update:course:{$course->id}:v{$version}:{$admin->id}"
                    )->toString();

                    if (!DB::table('notifications')->where('id', $myActivityNotifId)->exists()) {
                        $this->deliverNotificationSafely(
                            recipient: $admin,
                            notification: new CourseContentUpdatedNotification(
                                course: $course,
                                contentVersion: $version,
                                user: $admin,
                                changeType: $eventType === 'course_created' ? 'details_updated' : $eventType,
                                changeContext: $context
                            ),
                            expectedNotificationId: $myActivityNotifId
                        );
                    }
                }
            }

            $this->dispatchAdminOpsNotifications(
                course: $course,
                eventType: $eventType,
                version: $version,
                actor: $actor,
                context: $context,
                adminUsers: $adminUsers
            );
        });
    }

    /**
     * Send AdminCourseActivityNotification (category=admin_ops) to all active Administrators.
     *
     * @param array<string, mixed> $context
     * @param Collection<int, User>|null $adminUsers
     */
    protected function dispatchAdminOpsNotifications(
        Course $course,
        string $eventType,
        int $version,
        ?User $actor = null,
        array $context = [],
        ?Collection $adminUsers = null
    ): void {
        $admins = $adminUsers ?? $this->getActiveAdminRecipients($actor);
        foreach ($admins as $admin) {
            $adminOpsId = Uuid::uuid5(
                Uuid::NAMESPACE_OID,
                "admin_course_ops:{$course->id}:{$eventType}:v{$version}:{$admin->id}"
            )->toString();

            if (!DB::table('notifications')->where('id', $adminOpsId)->exists()) {
                $this->deliverNotificationSafely(
                    recipient: $admin,
                    notification: new AdminCourseActivityNotification(
                        course: $course,
                        eventType: $eventType,
                        contentVersion: $version,
                        actor: $actor,
                        recipient: $admin,
                        activityContext: $context
                    ),
                    expectedNotificationId: $adminOpsId
                );
            }
        }
    }

    /**
     * Resolve all active Administrator accounts (Protected Owner + active capability holders + current actor).
     *
     * @return Collection<int, User>
     */
    protected function getActiveAdminRecipients(?User $actor = null): Collection
    {
        $admins = User::query()
            ->where('status', 'active')
            ->where(function ($outer) use ($actor) {
                $outer->where('email', User::PROTECTED_OWNER_EMAIL)
                    ->orWhereHas('capabilities', function ($query) {
                        $query->where('status', 'active')
                            ->whereIn('capability', AdminCapabilities::ALL);
                    });

                if ($actor?->id) {
                    $outer->orWhere('id', $actor->id);
                }
            })
            ->with('notificationPreferences')
            ->get();

        return $admins->unique('id')->values();
    }

    /**
     * Deliver a notification across configured channels ('database' + 'mail') while isolating
     * SMTP/mail transport errors so in-app ('database') persistence never fails.
     */
    protected function deliverNotificationSafely(
        User $recipient,
        Notification $notification,
        string $expectedNotificationId
    ): void {
        try {
            $recipient->notify($notification);
        } catch (\Throwable $e) {
            Log::warning('Course notification mail transport warning; ensuring in-app persistence', [
                'recipient_id' => $recipient->id,
                'notification' => get_class($notification),
                'error' => $e->getMessage(),
            ]);

            if (config('queue.default') === 'sync' && config('mail.default') === 'smtp') {
                config(['mail.default' => 'log']);
            }

            try {
                if (!DB::table('notifications')->where('id', $expectedNotificationId)->exists()) {
                    $recipient->notifyNow($notification, ['database']);
                }
            } catch (\Throwable $inner) {
                // Prevent secondary transport exceptions from aborting the notification batch
            }
        }
    }

    /**
     * Compute approximate IQD display label from USD cents ($1 = 1,300 IQD).
     */
    protected function formatIqdPrice(int $priceCents): string
    {
        $usd = $priceCents / 100;
        $iqd = round($usd * 1300);
        return number_format($iqd) . ' IQD';
    }

    /**
     * Normalize `categories` array and `category_ar` / `category_en` fields for course creation or update.
     *
     * @return array{0: array<int, array{name_ar: string, name_en: string}>, 1: ?string, 2: ?string}
     */
    protected function resolveCategoriesForWrite(array $data, ?Course $existingCourse = null): array
    {
        $normalized = [];

        if (array_key_exists('categories', $data) && is_array($data['categories'])) {
            foreach ($data['categories'] as $item) {
                if (!is_array($item)) {
                    continue;
                }
                $ar = trim((string) ($item['name_ar'] ?? $item['category_ar'] ?? ''));
                $en = trim((string) ($item['name_en'] ?? $item['category_en'] ?? ''));
                if ($ar === '' && $en === '') {
                    continue;
                }
                $ar = $ar !== '' ? $ar : $en;
                $en = $en !== '' ? $en : $ar;
                $key = mb_strtolower($en) . '|' . mb_strtolower($ar);
                $normalized[$key] = [
                    'name_ar' => $ar,
                    'name_en' => $en,
                ];
            }
        } elseif (array_key_exists('category_ar', $data) || array_key_exists('category_en', $data)) {
            $ar = array_key_exists('category_ar', $data)
                ? trim((string) ($data['category_ar'] ?? ''))
                : trim((string) ($existingCourse?->category_ar ?? ''));
            $en = array_key_exists('category_en', $data)
                ? trim((string) ($data['category_en'] ?? ''))
                : trim((string) ($existingCourse?->category_en ?? ''));

            if ($ar !== '' || $en !== '') {
                $ar = $ar !== '' ? $ar : $en;
                $en = $en !== '' ? $en : $ar;
                $normalized[] = [
                    'name_ar' => $ar,
                    'name_en' => $en,
                ];
            }
        } elseif ($existingCourse !== null) {
            $normalized = $existingCourse->getNormalizedCategories();
        }

        $list = array_values($normalized);
        $primaryAr = $list[0]['name_ar'] ?? null;
        $primaryEn = $list[0]['name_en'] ?? null;

        return [$list, $primaryAr, $primaryEn];
    }

    /**
     * Load the `landing.courses_display` section content merged with canonical defaults.
     */
    protected function getCoursesDisplaySetting(): array
    {
        /** @var \App\Services\LandingCmsService $cmsService */
        $cmsService = app(\App\Services\LandingCmsService::class);
        $section = $cmsService->getSection('courses_display');
        return is_array($section['content'] ?? null) ? $section['content'] : $cmsService->getDefaults('courses_display');
    }

    /**
     * Persist updated `landing.courses_display` content and invalidate CMS caches.
     */
    public function saveCoursesDisplaySetting(array $coursesDisplay, ?User $actor = null): void
    {
        \App\Models\PlatformSetting::updateOrCreate(
            ['key' => 'landing.courses_display'],
            [
                'value' => $coursesDisplay,
                'description' => 'Site-Wide CMS section: courses_display',
                'updated_by_user_id' => $actor?->id,
            ]
        );

        \App\Services\LandingCmsService::flushCmsCache('courses_display');
    }

    /**
     * Ensure any new category filters assigned to a course are also registered in `landing.courses_display.custom_categories`.
     *
     * @param array<int, array{name_ar: string, name_en: string}> $categories
     */
    protected function syncFiltersIntoCmsRegistry(array $categories, ?User $actor = null): void
    {
        if (empty($categories)) {
            return;
        }

        $coursesDisplay = $this->getCoursesDisplaySetting();
        $customCategories = is_array($coursesDisplay['custom_categories'] ?? null)
            ? $coursesDisplay['custom_categories']
            : [];

        $changed = false;
        foreach ($categories as $cat) {
            $ar = trim((string) ($cat['name_ar'] ?? ''));
            $en = trim((string) ($cat['name_en'] ?? ''));
            if ($ar === '' && $en === '') {
                continue;
            }
            $exists = false;
            foreach ($customCategories as $existing) {
                $exAr = mb_strtolower(trim((string) ($existing['name_ar'] ?? '')));
                $exEn = mb_strtolower(trim((string) ($existing['name_en'] ?? '')));
                if (($en !== '' && $exEn === mb_strtolower($en)) || ($ar !== '' && $exAr === mb_strtolower($ar))) {
                    $exists = true;
                    break;
                }
            }
            if (!$exists) {
                $customCategories[] = [
                    'id' => 'cat-' . Str::lower(Str::random(8)),
                    'name_ar' => $ar !== '' ? $ar : $en,
                    'name_en' => $en !== '' ? $en : $ar,
                ];
                $changed = true;
            }
        }

        if ($changed) {
            $coursesDisplay['custom_categories'] = array_values($customCategories);
            $this->saveCoursesDisplaySetting($coursesDisplay, $actor);
        }
    }

    /**
     * List all course category filter tabs with their linked course IDs and counts.
     */
    public function listCategoryFilters(): array
    {
        $coursesDisplay = $this->getCoursesDisplaySetting();
        $customCategories = is_array($coursesDisplay['custom_categories'] ?? null)
            ? $coursesDisplay['custom_categories']
            : [];

        $tabs = [];

        $findTabIndex = function (string $ar, string $en) use (&$tabs): ?int {
            $normAr = mb_strtolower(trim($ar));
            $normEn = mb_strtolower(trim($en));
            foreach ($tabs as $idx => $tab) {
                $tabAr = mb_strtolower(trim($tab['name_ar']));
                $tabEn = mb_strtolower(trim($tab['name_en']));
                if (($normEn !== '' && $tabEn === $normEn) || ($normAr !== '' && $tabAr === $normAr)) {
                    return $idx;
                }
            }
            return null;
        };

        foreach ($customCategories as $idx => $item) {
            $ar = trim((string) ($item['name_ar'] ?? $item['name_en'] ?? ''));
            $en = trim((string) ($item['name_en'] ?? $item['name_ar'] ?? ''));
            if ($ar === '' && $en === '') {
                continue;
            }
            if ($findTabIndex($ar, $en) === null) {
                $tabs[] = [
                    'id' => (string) ($item['id'] ?? ('cat-' . ($idx + 1))),
                    'key' => mb_strtolower($en !== '' ? $en : $ar),
                    'name_ar' => $ar !== '' ? $ar : $en,
                    'name_en' => $en !== '' ? $en : $ar,
                    'course_ids' => [],
                    'courses_count' => 0,
                ];
            }
        }

        $courses = Course::orderBy('created_at', 'desc')->get();
        foreach ($courses as $course) {
            foreach ($course->getNormalizedCategories() as $cat) {
                $ar = trim((string) ($cat['name_ar'] ?? ''));
                $en = trim((string) ($cat['name_en'] ?? ''));
                if ($ar === '' && $en === '') {
                    continue;
                }
                $existingIdx = $findTabIndex($ar, $en);
                if ($existingIdx !== null) {
                    if (!in_array((string) $course->id, $tabs[$existingIdx]['course_ids'], true)) {
                        $tabs[$existingIdx]['course_ids'][] = (string) $course->id;
                        $tabs[$existingIdx]['courses_count'] = count($tabs[$existingIdx]['course_ids']);
                    }
                } else {
                    $tabs[] = [
                        'id' => 'cat-' . substr(md5(mb_strtolower($en ?: $ar)), 0, 8),
                        'key' => mb_strtolower($en !== '' ? $en : $ar),
                        'name_ar' => $ar !== '' ? $ar : $en,
                        'name_en' => $en !== '' ? $en : $ar,
                        'course_ids' => [(string) $course->id],
                        'courses_count' => 1,
                    ];
                }
            }
        }

        return array_values($tabs);
    }

    /**
     * Create or update a category filter tab and optionally bulk-link/unlink courses to it.
     */
    public function upsertCategoryFilter(array $data, User $actor, AdminAuditContext $auditContext): array
    {
        return DB::transaction(function () use ($data, $actor, $auditContext) {
            $nameAr = trim((string) ($data['name_ar'] ?? $data['name_en'] ?? ''));
            $nameEn = trim((string) ($data['name_en'] ?? $data['name_ar'] ?? ''));
            if ($nameAr === '' && $nameEn === '') {
                throw new \InvalidArgumentException('Filter name is required in Arabic or English.');
            }
            $nameAr = $nameAr !== '' ? $nameAr : $nameEn;
            $nameEn = $nameEn !== '' ? $nameEn : $nameAr;

            $oldNameAr = trim((string) ($data['old_name_ar'] ?? ''));
            $oldNameEn = trim((string) ($data['old_name_en'] ?? ''));

            $coursesDisplay = $this->getCoursesDisplaySetting();
            $customCategories = is_array($coursesDisplay['custom_categories'] ?? null)
                ? $coursesDisplay['custom_categories']
                : [];

            $matchedCms = false;
            foreach ($customCategories as $idx => $item) {
                $itemAr = mb_strtolower(trim((string) ($item['name_ar'] ?? '')));
                $itemEn = mb_strtolower(trim((string) ($item['name_en'] ?? '')));
                $matchesOld = ($oldNameEn !== '' && $itemEn === mb_strtolower($oldNameEn))
                    || ($oldNameAr !== '' && $itemAr === mb_strtolower($oldNameAr));
                $matchesNew = $itemEn === mb_strtolower($nameEn) || $itemAr === mb_strtolower($nameAr);

                if ($matchesOld || $matchesNew) {
                    $customCategories[$idx]['name_ar'] = $nameAr;
                    $customCategories[$idx]['name_en'] = $nameEn;
                    $matchedCms = true;
                    break;
                }
            }

            if (!$matchedCms) {
                $customCategories[] = [
                    'id' => 'cat-' . Str::lower(Str::random(8)),
                    'name_ar' => $nameAr,
                    'name_en' => $nameEn,
                ];
            }

            $coursesDisplay['custom_categories'] = array_values($customCategories);
            $this->saveCoursesDisplaySetting($coursesDisplay, $actor);

            $hasCourseIdsList = array_key_exists('course_ids', $data) && is_array($data['course_ids']);
            $selectedCourseIds = $hasCourseIdsList
                ? array_map('strval', $data['course_ids'])
                : null;

            $courses = Course::all();
            foreach ($courses as $course) {
                $cats = $course->getNormalizedCategories();
                $newCats = [];
                $foundTarget = false;

                foreach ($cats as $cat) {
                    $cAr = mb_strtolower(trim((string) ($cat['name_ar'] ?? '')));
                    $cEn = mb_strtolower(trim((string) ($cat['name_en'] ?? '')));
                    $isMatch = $cEn === mb_strtolower($nameEn)
                        || $cAr === mb_strtolower($nameAr)
                        || ($oldNameEn !== '' && $cEn === mb_strtolower($oldNameEn))
                        || ($oldNameAr !== '' && $cAr === mb_strtolower($oldNameAr));

                    if ($isMatch) {
                        $foundTarget = true;
                        if ($selectedCourseIds === null || in_array((string) $course->id, $selectedCourseIds, true)) {
                            $newCats[] = ['name_ar' => $nameAr, 'name_en' => $nameEn];
                        }
                    } else {
                        $newCats[] = $cat;
                    }
                }

                if (!$foundTarget && $selectedCourseIds !== null && in_array((string) $course->id, $selectedCourseIds, true)) {
                    $newCats[] = ['name_ar' => $nameAr, 'name_en' => $nameEn];
                }

                if ($newCats !== $cats) {
                    $course->update([
                        'categories' => array_values($newCats),
                        'category_ar' => $newCats[0]['name_ar'] ?? null,
                        'category_en' => $newCats[0]['name_en'] ?? null,
                    ]);
                }
            }

            $this->clearCatalogCache();

            return $this->listCategoryFilters();
        });
    }

    /**
     * Delete a category filter tab and automatically unlink it from all courses while keeping courses active under "All Courses" and their other filters.
     */
    public function deleteCategoryFilter(array $data, User $actor, AdminAuditContext $auditContext): array
    {
        return DB::transaction(function () use ($data, $actor, $auditContext) {
            $targetAr = mb_strtolower(trim((string) ($data['name_ar'] ?? '')));
            $targetEn = mb_strtolower(trim((string) ($data['name_en'] ?? '')));
            $targetKey = mb_strtolower(trim((string) ($data['key'] ?? '')));

            $coursesDisplay = $this->getCoursesDisplaySetting();
            $customCategories = is_array($coursesDisplay['custom_categories'] ?? null)
                ? $coursesDisplay['custom_categories']
                : [];

            $filteredCms = array_values(array_filter($customCategories, function ($item) use ($targetAr, $targetEn, $targetKey) {
                $itemAr = mb_strtolower(trim((string) ($item['name_ar'] ?? '')));
                $itemEn = mb_strtolower(trim((string) ($item['name_en'] ?? '')));
                if ($targetEn !== '' && $itemEn === $targetEn) {
                    return false;
                }
                if ($targetAr !== '' && $itemAr === $targetAr) {
                    return false;
                }
                if ($targetKey !== '' && ($itemEn === $targetKey || $itemAr === $targetKey)) {
                    return false;
                }
                return true;
            }));

            $coursesDisplay['custom_categories'] = $filteredCms;
            $this->saveCoursesDisplaySetting($coursesDisplay, $actor);

            $courses = Course::all();
            foreach ($courses as $course) {
                $cats = $course->getNormalizedCategories();
                $remaining = array_values(array_filter($cats, function ($cat) use ($targetAr, $targetEn, $targetKey) {
                    $cAr = mb_strtolower(trim((string) ($cat['name_ar'] ?? '')));
                    $cEn = mb_strtolower(trim((string) ($cat['name_en'] ?? '')));
                    if ($targetEn !== '' && $cEn === $targetEn) {
                        return false;
                    }
                    if ($targetAr !== '' && $cAr === $targetAr) {
                        return false;
                    }
                    if ($targetKey !== '' && ($cEn === $targetKey || $cAr === $targetKey)) {
                        return false;
                    }
                    return true;
                }));

                if (count($remaining) !== count($cats)
                    || ($targetEn !== '' && mb_strtolower((string) $course->category_en) === $targetEn)
                    || ($targetAr !== '' && mb_strtolower((string) $course->category_ar) === $targetAr)
                ) {
                    $course->update([
                        'categories' => $remaining,
                        'category_ar' => $remaining[0]['name_ar'] ?? null,
                        'category_en' => $remaining[0]['name_en'] ?? null,
                    ]);
                }
            }

            $this->clearCatalogCache();

            return $this->listCategoryFilters();
        });
    }

    /**
     * Merge and sanitize Course-level section_settings while guaranteeing valid resource IDs.
     *
     * @param  array<string, mixed>  $incoming
     * @param  array<string, mixed>|null  $existing
     * @return array<string, mixed>
     */
    protected function normalizeCourseSectionSettings(array $incoming, ?array $existing = null): array
    {
        $merged = is_array($existing) ? $existing : [];

        foreach (['outcomes', 'lesson_summary', 'examination_list', 'attached_files', 'tasks_notes'] as $sectionKey) {
            if (!array_key_exists($sectionKey, $incoming) || !is_array($incoming[$sectionKey])) {
                continue;
            }
            $section = $incoming[$sectionKey];
            if ($sectionKey === 'attached_files' && isset($section['items']) && is_array($section['items'])) {
                $section['items'] = $this->normalizeAttachmentItems($section['items']);
            }
            $merged[$sectionKey] = $section;
        }

        return $merged;
    }

    /**
     * Sanitize Part-level lesson_sections overrides and guarantee valid resource IDs.
     *
     * @param  array<string, mixed>  $incoming
     * @return array<string, mixed>
     */
    protected function normalizePartLessonSections(array $incoming): array
    {
        if (isset($incoming['resources']) && is_array($incoming['resources'])) {
            $incoming['resources'] = $this->normalizeAttachmentItems($incoming['resources']);
        }

        return $incoming;
    }

    /**
     * @param  array<int, mixed>  $items
     * @return array<int, array<string, mixed>>
     */
    protected function normalizeAttachmentItems(array $items): array
    {
        $normalized = [];
        foreach ($items as $item) {
            if (!is_array($item)) {
                continue;
            }
            $rawId = trim((string) ($item['id'] ?? ''));
            $safeId = ($rawId !== '' && preg_match('/^[a-zA-Z0-9_-]+$/', $rawId))
                ? $rawId
                : ('att_' . Str::lower(Str::random(10)));
            $titleAr = trim((string) ($item['title_ar'] ?? ''));
            $titleEn = trim((string) ($item['title_en'] ?? ''));
            $url = isset($item['url']) ? trim((string) $item['url']) : '';
            if ($titleAr === '' && $titleEn === '' && $url === '') {
                continue;
            }
            $normalized[] = [
                'id' => $safeId,
                'title_ar' => $titleAr !== '' ? $titleAr : ($titleEn !== '' ? $titleEn : 'ملف مرفق'),
                'title_en' => $titleEn !== '' ? $titleEn : ($titleAr !== '' ? $titleAr : 'Attachment'),
                'type' => in_array($item['type'] ?? 'pdf', ['pdf', 'image', 'chart', 'guide', 'schematic'], true)
                    ? (string) $item['type']
                    : 'pdf',
                'url' => $url !== '' ? $url : null,
                'size' => trim((string) ($item['size'] ?? '')),
            ];
        }

        return array_values($normalized);
    }
}

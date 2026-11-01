<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Models\Course;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BackendUserFriendlyErrorsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware('api')->prefix('api/v1/_test-errors')->group(function () {
            Route::get('/course/{course}', fn (Course $course) => response()->json(['id' => $course->id]));
            Route::get('/sql-crash', function () {
                throw new QueryException(
                    'sqlite',
                    'SELECT * FROM secret_internal_ledger WHERE token = ?',
                    ['secret'],
                    new \PDOException('SQLSTATE[HY000]: General error: 1 no such table: secret_internal_ledger')
                );
            });
            Route::get('/runtime-crash', function () {
                throw new \RuntimeException('Call to a member function length() on null in /var/www/app/Services/OrderService.php:142');
            });
            Route::post('/validate', function (\Illuminate\Http\Request $request) {
                $request->validate([
                    'email' => ['required', 'email'],
                ]);

                return response()->json(['status' => 'success']);
            });
        });
    }

    public function test_unauthenticated_requests_return_localized_user_friendly_401(): void
    {
        $arResponse = $this->withHeaders(['X-Locale' => 'ar'])
            ->getJson('/api/v1/notifications');

        $arResponse->assertStatus(401)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_UNAUTHORIZED')
            ->assertJsonPath('message', 'انتهت جلسة تسجيل الدخول أو يلزم تسجيل الدخول للمتابعة.');

        $enResponse = $this->withHeaders(['X-Locale' => 'en'])
            ->getJson('/api/v1/notifications');

        $enResponse->assertStatus(401)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_UNAUTHORIZED')
            ->assertJsonPath('message', 'Unauthenticated or session expired.');
    }

    public function test_route_model_binding_404_never_leaks_eloquent_model_class_names(): void
    {
        $arResponse = $this->withHeaders(['X-Locale' => 'ar'])
            ->getJson('/api/v1/_test-errors/course/999999');

        $arResponse->assertStatus(404)
            ->assertJsonPath('code', 'ERR_NOT_FOUND')
            ->assertJsonPath('message', 'المحتوى أو السجل المطلوب غير موجود أو لم يعد متاحاً.');
        $this->assertStringNotContainsString('App\\Models', (string) $arResponse->getContent());
        $this->assertStringNotContainsString('No query results', (string) $arResponse->getContent());

        $enResponse = $this->withHeaders(['X-Locale' => 'en'])
            ->getJson('/api/v1/_test-errors/course/999999');

        $enResponse->assertStatus(404)
            ->assertJsonPath('code', 'ERR_NOT_FOUND')
            ->assertJsonPath('message', 'Requested resource not found.');
        $this->assertStringNotContainsString('App\\Models', (string) $enResponse->getContent());
    }

    public function test_validation_errors_respect_x_locale_header_in_arabic_and_english(): void
    {
        $arResponse = $this->withHeaders(['X-Locale' => 'ar'])
            ->postJson('/api/v1/_test-errors/validate', ['email' => 'not-an-email']);

        $arResponse->assertStatus(422)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_VALIDATION');
        $this->assertMatchesRegularExpression('/[\x{0600}-\x{06FF}]/u', (string) $arResponse->json('message'));
        $this->assertMatchesRegularExpression('/[\x{0600}-\x{06FF}]/u', (string) $arResponse->json('errors.email.0'));

        $enResponse = $this->withHeaders(['X-Locale' => 'en'])
            ->postJson('/api/v1/_test-errors/validate', ['email' => 'not-an-email']);

        $enResponse->assertStatus(422)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_VALIDATION');
        $this->assertStringContainsString('email', strtolower((string) $enResponse->json('message')));
    }

    public function test_database_and_runtime_500_exceptions_never_leak_sql_or_file_paths(): void
    {
        $sqlAr = $this->withHeaders(['X-Locale' => 'ar'])
            ->getJson('/api/v1/_test-errors/sql-crash');

        $sqlAr->assertStatus(500)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'ERR_INTERNAL_SERVER')
            ->assertJsonPath('message', 'تعذّر إتمام العملية حالياً بسبب مشكلة تقنية مؤقتة. يرجى المحاولة مرة أخرى بعد قليل.');
        $this->assertStringNotContainsString('SQLSTATE', (string) $sqlAr->getContent());
        $this->assertStringNotContainsString('secret_internal_ledger', (string) $sqlAr->getContent());

        $runtimeEn = $this->withHeaders(['X-Locale' => 'en'])
            ->getJson('/api/v1/_test-errors/runtime-crash');

        $runtimeEn->assertStatus(500)
            ->assertJsonPath('status', 'error')
            ->assertJsonPath('code', 'ERR_INTERNAL_SERVER')
            ->assertJsonPath('message', 'We encountered a temporary issue while processing your request. Please try again shortly.');
        $this->assertStringNotContainsString('/var/www', (string) $runtimeEn->getContent());
        $this->assertStringNotContainsString('OrderService', (string) $runtimeEn->getContent());
    }

    public function test_admin_capability_middleware_returns_clean_localized_403_without_internal_slugs_for_arabic(): void
    {
        $learner = User::factory()->create();
        Sanctum::actingAs($learner, ['*']);

        $arResponse = $this->withHeaders(['X-Locale' => 'ar'])
            ->getJson('/api/v1/admin/settings');

        $arResponse->assertStatus(403)
            ->assertJsonPath('status', 'fail')
            ->assertJsonPath('code', 'ERR_FORBIDDEN');
        $this->assertMatchesRegularExpression('/[\x{0600}-\x{06FF}]/u', (string) $arResponse->json('message'));
    }
}

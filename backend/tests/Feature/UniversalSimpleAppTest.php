<?php

namespace Tests\Feature;

use App\Models\AffiliateLedgerEntry;
use App\Models\Course;
use App\Models\CoursePart;
use App\Models\Draw;
use App\Models\Ticket;
use App\Models\User;
use App\Services\OtpAuthService;
use App\Services\OrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class UniversalSimpleAppTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\CourseCatalogSeeder::class);
        $this->seed(\Database\Seeders\PromotionalDrawSeeder::class);
    }

    public function test_universal_catalog_exposes_usd_pricing_6_bundle_tickets_and_multimodal_metadata(): void
    {
        $response = $this->getJson('/api/v1/catalog/courses');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $courses = $response->json('data');
        $this->assertGreaterThanOrEqual(4, count($courses));

        $autoDetailing = collect($courses)->firstWhere('slug', 'auto-detailing');
        $this->assertNotNull($autoDetailing);
        $this->assertEquals(1000, $autoDetailing['bundle_price_cents']);
        $this->assertEquals(12, $autoDetailing['bundle_promotional_tickets']);
        $this->assertEquals('$10.00', $autoDetailing['display_price_label']);
        $this->assertArrayHasKey('sales_count', $autoDetailing);
        $this->assertArrayHasKey('rating_score', $autoDetailing);

        $detailResponse = $this->getJson('/api/v1/catalog/courses/auto-detailing');
        $detailResponse->assertStatus(200);
        $firstPart = $detailResponse->json('data.parts.0');
        $this->assertEquals(200, $firstPart['part_price_cents']);
        $this->assertEquals(1, $firstPart['part_promotional_tickets']);
        $this->assertEquals('$2.00', $firstPart['display_price_label']);
        $this->assertNotEmpty($firstPart['audio_url']);
        $this->assertNotEmpty($firstPart['pdf_url']);
        $this->assertArrayNotHasKey('duration_minutes', $firstPart);
    }

    public function test_three_tier_promotional_draws_are_seeded_with_universal_usd_prizes(): void
    {
        $draws = Draw::with('prize')->where('status', 'active')->get();
        $this->assertGreaterThanOrEqual(3, $draws->count());

        $monthly = $draws->firstWhere('tier', 'monthly');
        $weekly = $draws->firstWhere('tier', 'weekly');
        $daily = $draws->firstWhere('tier', 'daily');

        $this->assertNotNull($monthly);
        $this->assertEquals(10000000, $monthly->prize->valuation_usd_cents);

        $this->assertNotNull($weekly);
        $this->assertEquals(3000000, $weekly->prize->valuation_usd_cents);

        $this->assertNotNull($daily);
        $this->assertEquals(600000, $daily->prize->valuation_usd_cents);
    }

    public function test_40_percent_instant_cash_commission_on_bundle_and_part_orders(): void
    {
        $referrer = User::factory()->create(['learner_code' => 'LRN-UNIV40']);
        $buyer = User::factory()->create();
        $course = Course::where('slug', 'auto-detailing')->firstOrFail();
        $part = CoursePart::where('course_id', $course->id)->firstOrFail();

        $orderService = app(OrderService::class);

        // 1. $10.00 bundle -> $4.00 (400 cents) instant available commission
        $bundleRes = $orderService->createOrder([
            'email' => $buyer->email,
            'user_id' => $buyer->id,
            'course_id' => $course->id,
            'item_type' => 'bundle',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'universal terms',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-UNIV40',
        ]);
        $fulfilledBundle = $orderService->fulfillOrder($bundleRes['order']);
        $this->assertEquals('completed', $fulfilledBundle->status);

        $bundleLedger = AffiliateLedgerEntry::where('order_id', $fulfilledBundle->id)
            ->where('entry_type', 'sales_commission')
            ->first();
        $this->assertNotNull($bundleLedger);
        $this->assertEquals(400, $bundleLedger->amount_cents);
        $this->assertEquals('available', $bundleLedger->status);

        // 2. $2.00 part -> $0.80 (80 cents) instant available commission
        $buyer2 = User::factory()->create();
        $partRes = $orderService->createOrder([
            'email' => $buyer2->email,
            'user_id' => $buyer2->id,
            'course_id' => $course->id,
            'course_part_id' => $part->id,
            'item_type' => 'part',
            'legal_terms_agreed' => true,
            'legal_shield_text' => 'universal terms',
            'idempotency_key' => (string) Str::uuid(),
            'referral_code' => 'LRN-UNIV40',
        ]);
        $fulfilledPart = $orderService->fulfillOrder($partRes['order']);

        $partLedger = AffiliateLedgerEntry::where('order_id', $fulfilledPart->id)
            ->where('entry_type', 'sales_commission')
            ->first();
        $this->assertNotNull($partLedger);
        $this->assertEquals(80, $partLedger->amount_cents);
        $this->assertEquals('available', $partLedger->status);
    }

    public function test_anti_sybil_device_limit_and_5_referred_signups_mint_invite_bonus_ticket(): void
    {
        config(['knzin.auth.expose_dev_otp' => true]);
        $referrer = User::factory()->create(['learner_code' => 'LRN-INV5']);
        $otpService = app(OtpAuthService::class);

        // Register 5 distinct referred users with unique device fingerprints
        for ($i = 1; $i <= 5; $i++) {
            $email = "new_referred_{$i}@example.com";
            $challenge = $otpService->sendOtp($email, '127.0.0.1');
            $result = $otpService->verifyOtp(
                $email,
                $challenge['dev_code'],
                'LRN-INV5',
                "fp-unique-device-{$i}"
            );
            $this->assertEquals($referrer->id, $result['user']->referred_by_user_id);
        }

        // Referrer should now have 1 Invite Bonus Ticket (order_id = null)
        $bonusTickets = Ticket::where('user_id', $referrer->id)
            ->whereNull('order_id')
            ->get();
        $this->assertEquals(1, $bonusTickets->count());

        // Attempt to register a 6th account using an already-used device fingerprint ("fp-unique-device-1")
        $dupEmail = 'sybil_duplicate@example.com';
        $dupChallenge = $otpService->sendOtp($dupEmail, '127.0.0.1');

        $this->expectException(\Illuminate\Validation\ValidationException::class);
        $otpService->verifyOtp($dupEmail, $dupChallenge['dev_code'], 'LRN-INV5', 'fp-unique-device-1');
    }

    public function test_universal_15_dollar_payout_threshold_with_mastercard_and_interest_quiz(): void
    {
        $user = User::factory()->create(['learner_code' => 'LRN-PAY15']);

        // Credit $16.00 (1600 cents) available commission
        AffiliateLedgerEntry::create([
            'user_id' => $user->id,
            'entry_type' => 'sales_commission',
            'amount_cents' => 1600,
            'currency' => 'USD',
            'status' => 'available',
            'matures_at' => now()->subMinute(),
            'idempotency_key' => 'test-seed-commission-1600',
            'description_ar' => 'عمولة مبيعات فورية (40%)',
            'description_en' => 'Instant Sales Commission (40%)',
        ]);

        Sanctum::actingAs($user);

        // 1. Submit First-Purchase Interest Quiz
        $quizResponse = $this->postJson('/api/v1/dashboard/interest-quiz', [
            'choice' => 'both',
        ]);
        $quizResponse->assertStatus(200)
            ->assertJsonPath('data.interest_quiz_choice', 'both')
            ->assertJsonPath('data.has_completed_interest_quiz', true);

        // 2. Request $15.00 payout via MasterCard without governorate
        $payoutResponse = $this->postJson('/api/v1/affiliate/payouts/request', [
            'amount_cents' => 1500,
            'payout_method' => 'mastercard',
            'recipient_details' => [
                'account_name' => 'Universal Partner',
                'account_identifier' => '5412-XXXX-XXXX-9999',
            ],
        ]);
        $payoutResponse->assertStatus(201)
            ->assertJsonPath('data.amount_cents', 1500)
            ->assertJsonPath('data.payout_method', 'mastercard');
    }
}

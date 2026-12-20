<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private const SHOP = ['shop_name' => 'ভাই ভাই স্টোর', 'phone' => '01712345678', 'pin' => '012345'];

    public function test_a_shop_can_register_and_log_in(): void
    {
        $this->postJson('/api/register', self::SHOP)
            ->assertCreated()
            ->assertJsonStructure(['token', 'user' => ['id', 'shop_name', 'phone']])
            ->assertJsonMissingPath('user.password');

        $this->assertNotSame(self::SHOP['pin'], User::sole()->password);
        $this->postJson('/api/login', self::SHOP)->assertOk()->assertJsonPath('user.shop_name', 'ভাই ভাই স্টোর');
    }

    /**
     * @param  array<string, string>  $change
     */
    #[DataProvider('invalidRegistrations')]
    public function test_invalid_registration_is_rejected(array $change, string $field): void
    {
        $this->postJson('/api/register', [...self::SHOP, ...$change])->assertJsonValidationErrors($field);
    }

    /**
     * @return array<string, array{array<string, string>, string}>
     */
    public static function invalidRegistrations(): array
    {
        return [
            'short PIN' => [['pin' => '12345'], 'pin'],
            'letters in PIN' => [['pin' => '12345a'], 'pin'],
            'bad phone' => [['phone' => '01212345678'], 'phone'],
            'no shop name' => [['shop_name' => ' '], 'shop_name'],
        ];
    }

    public function test_a_phone_number_can_register_only_once(): void
    {
        User::factory()->create(['phone' => self::SHOP['phone']]);

        $this->postJson('/api/register', self::SHOP)->assertJsonValidationErrors('phone');
    }

    public function test_a_new_login_signs_out_the_previous_phone(): void
    {
        $old = $this->postJson('/api/register', self::SHOP)->json('token');
        $new = $this->postJson('/api/login', self::SHOP)->json('token');

        $this->withToken($old)->getJson('/api/ledger')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($new)->getJson('/api/ledger')->assertOk();
    }

    public function test_logout_ends_the_session(): void
    {
        $token = $this->postJson('/api/register', self::SHOP)->json('token');

        $this->withToken($token)->postJson('/api/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/ledger')->assertUnauthorized();
    }

    public function test_pin_guesses_are_limited_per_phone_across_ip_addresses(): void
    {
        User::factory()->create(['phone' => self::SHOP['phone']]);

        for ($i = 1; $i <= 20; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.$i"])
                ->postJson('/api/login', self::SHOP)->assertUnprocessable();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])
            ->postJson('/api/login', self::SHOP)->assertTooManyRequests();
    }
}

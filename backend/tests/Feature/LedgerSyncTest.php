<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class LedgerSyncTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    /** @var array<string, mixed> */
    private array $party;

    /** @var array<string, mixed> */
    private array $entry;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        Sanctum::actingAs($this->user);

        $times = ['createdAt' => 1_797_000_000_000, 'updatedAt' => 1_797_000_000_000, 'deletedAt' => null];
        $this->party = ['id' => (string) Str::uuid(), 'type' => 'customer', 'name' => 'রফিক', 'phone' => '', ...$times];
        $this->entry = [
            'id' => (string) Str::uuid(), 'partyId' => $this->party['id'], 'type' => 'gave',
            'amount' => 99_999_999_999, 'note' => '', 'date' => '2026-12-21', ...$times,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function sync(array $data): TestResponse
    {
        return $this->postJson('/api/ledger/sync', $data + ['parties' => [], 'entries' => [], 'cashEntries' => []]);
    }

    public function test_synced_records_come_back_unchanged(): void
    {
        $cash = [...$this->entry, 'type' => 'in', 'note' => 'চা'];
        unset($cash['partyId']);

        $this->sync(['parties' => [$this->party], 'entries' => [$this->entry], 'cashEntries' => [$cash]])->assertNoContent();

        $data = $this->getJson('/api/ledger')->assertOk()->json();
        foreach (['parties' => $this->party, 'entries' => $this->entry, 'cashEntries' => $cash] as $list => $expected) {
            ksort($expected);
            ksort($data[$list][0]);
            $this->assertSame($expected, $data[$list][0]);
        }
    }

    public function test_repeated_sync_does_not_duplicate(): void
    {
        $data = ['parties' => [$this->party], 'entries' => [$this->entry]];
        $this->sync($data)->assertNoContent();
        $this->sync($data)->assertNoContent();

        $this->assertDatabaseCount('parties', 1);
        $this->assertDatabaseCount('entries', 1);
    }

    public function test_only_a_newer_change_replaces_a_record(): void
    {
        $this->sync(['parties' => [$this->party], 'entries' => [$this->entry]]);
        $time = $this->entry['updatedAt'];

        $this->sync(['entries' => [[...$this->entry, 'amount' => 200, 'updatedAt' => $time + 5, 'deletedAt' => $time + 5]]])->assertNoContent();
        $this->sync(['entries' => [[...$this->entry, 'amount' => 300, 'updatedAt' => $time + 1]]])->assertNoContent();

        $this->getJson('/api/ledger')
            ->assertJsonPath('entries.0.amount', 200)
            ->assertJsonPath('entries.0.deletedAt', $time + 5);
    }

    public function test_shops_cannot_see_or_change_records_of_each_other(): void
    {
        $this->sync(['parties' => [$this->party]]);

        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/ledger')->assertJsonCount(0, 'parties');
        $this->sync(['entries' => [$this->entry]])->assertJsonValidationErrors('entries');
        $this->sync(['parties' => [[...$this->party, 'name' => 'Changed', 'updatedAt' => $this->party['updatedAt'] + 9]]])->assertNoContent();

        Sanctum::actingAs($this->user);
        $this->getJson('/api/ledger')->assertJsonCount(1, 'parties')->assertJsonPath('parties.0.name', 'রফিক');
    }

    public function test_a_failed_sync_saves_nothing(): void
    {
        $orphan = [...$this->entry, 'partyId' => (string) Str::uuid()];

        $this->sync(['parties' => [$this->party], 'entries' => [$orphan]])->assertJsonValidationErrors('entries');

        $this->assertDatabaseCount('parties', 0);
    }

    /**
     * @param  array<string, mixed>  $change
     */
    #[DataProvider('invalidEntries')]
    public function test_invalid_entries_are_rejected(array $change): void
    {
        $this->sync(['parties' => [$this->party], 'entries' => [[...$this->entry, ...$change]]])
            ->assertJsonValidationErrors('entries.0.'.array_key_first($change));
    }

    /**
     * @return array<string, array{array<string, mixed>}>
     */
    public static function invalidEntries(): array
    {
        return [
            'zero amount' => [['amount' => 0]],
            'fractional amount' => [['amount' => 1.5]],
            'too large amount' => [['amount' => 100_000_000_000]],
            'unknown type' => [['type' => 'other']],
            'impossible date' => [['date' => '2026-02-30']],
            'bad id' => [['id' => '1']],
        ];
    }

    public function test_login_is_required(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/ledger')->assertUnauthorized();
        $this->sync([])->assertUnauthorized();
    }
}

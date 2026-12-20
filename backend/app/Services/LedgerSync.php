<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Stores and returns ledger records in the shape the app uses.
 */
class LedgerSync
{
    private const INTEGER_FIELDS = ['amount', 'createdAt', 'updatedAt', 'deletedAt'];

    /** Fields that may be empty. Laravel turns an empty string into null. */
    private const TEXT_FIELDS = ['note', 'phone'];

    private const COMMON_FIELDS = ['id', 'createdAt', 'updatedAt', 'deletedAt'];

    /** Parties come first because entries refer to them. */
    private const LISTS = [
        'parties' => ['table' => 'parties', 'fields' => ['type', 'name', 'phone']],
        'entries' => ['table' => 'entries', 'fields' => ['partyId', 'type', 'amount', 'note', 'date']],
        'cashEntries' => ['table' => 'cash_entries', 'fields' => ['type', 'amount', 'note', 'date']],
    ];

    /**
     * @return array<string, list<array<string, mixed>>>
     */
    public function all(User $user): array
    {
        $result = [];
        foreach (self::LISTS as $list => ['table' => $table, 'fields' => $fields]) {
            $result[$list] = DB::table($table)
                ->where('user_id', $user->id)
                ->get()
                ->map(fn (object $row) => $this->toRecord((array) $row, $fields))
                ->all();
        }

        return $result;
    }

    /**
     * Saves each record unless the stored copy is the same age or newer.
     * Sending the same data twice is therefore safe.
     *
     * @param  array<string, list<array<string, mixed>>>  $data
     */
    public function save(User $user, array $data): void
    {
        DB::transaction(function () use ($user, $data) {
            // Makes concurrent syncs of one shop wait for each other.
            User::whereKey($user->id)->lockForUpdate()->first();

            foreach (self::LISTS as $list => ['table' => $table, 'fields' => $fields]) {
                if ($list === 'entries') {
                    $this->ensurePartiesExist($user, $data[$list]);
                }
                $this->saveList($user, $table, $fields, $data[$list]);
            }
        });
    }

    /**
     * @param  list<string>  $fields
     * @param  list<array<string, mixed>>  $records
     */
    private function saveList(User $user, string $table, array $fields, array $records): void
    {
        $stored = DB::table($table)
            ->where('user_id', $user->id)
            ->whereIn('id', array_column($records, 'id'))
            ->pluck('updated_at', 'id');

        $rows = collect($records)
            ->filter(fn (array $record) => $record['updatedAt'] > ($stored[$record['id']] ?? -1))
            ->map(fn (array $record) => $this->toRow($user, $record, $fields))
            ->values()
            ->all();

        if ($rows !== []) {
            DB::table($table)->upsert($rows, ['user_id', 'id']);
        }
    }

    /**
     * @param  list<array<string, mixed>>  $entries
     */
    private function ensurePartiesExist(User $user, array $entries): void
    {
        $ids = array_unique(array_column($entries, 'partyId'));
        $found = DB::table('parties')->where('user_id', $user->id)->whereIn('id', $ids)->count();

        if ($found !== count($ids)) {
            throw ValidationException::withMessages(['entries' => 'An entry refers to an unknown party.']);
        }
    }

    /**
     * @param  array<string, mixed>  $record
     * @param  list<string>  $fields
     * @return array<string, mixed>
     */
    private function toRow(User $user, array $record, array $fields): array
    {
        $row = ['user_id' => $user->id];
        foreach ([...self::COMMON_FIELDS, ...$fields] as $field) {
            $value = $record[$field] ?? null;
            $row[Str::snake($field)] = in_array($field, self::TEXT_FIELDS, true) ? (string) $value : $value;
        }

        return $row;
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  list<string>  $fields
     * @return array<string, mixed>
     */
    private function toRecord(array $row, array $fields): array
    {
        $record = [];
        foreach ([...self::COMMON_FIELDS, ...$fields] as $field) {
            $value = $row[Str::snake($field)];
            $record[$field] = in_array($field, self::INTEGER_FIELDS, true) && $value !== null ? (int) $value : $value;
        }

        return $record;
    }
}

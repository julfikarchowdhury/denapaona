<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SyncLedgerRequest extends FormRequest
{
    /** Largest accepted amount in poisha. Matches MAX_POISHA in the app. */
    private const MAX_AMOUNT = 99_999_999_999;

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            ...$this->recordRules('parties', [
                'type' => ['required', 'in:customer,supplier'],
                'name' => ['required', 'string', 'max:100'],
                'phone' => ['nullable', 'string', 'regex:/^01[3-9]\d{8}$/D'],
            ]),
            ...$this->recordRules('entries', [
                'partyId' => ['required', 'uuid'],
                'type' => ['required', 'in:gave,got'],
                ...$this->moneyRules(),
            ]),
            ...$this->recordRules('cashEntries', [
                'type' => ['required', 'in:in,out'],
                ...$this->moneyRules(),
            ]),
        ];
    }

    /**
     * @param  array<string, list<string>>  $fields
     * @return array<string, list<string>>
     */
    private function recordRules(string $list, array $fields): array
    {
        $fields += [
            'id' => ['required', 'uuid'],
            'createdAt' => ['required', 'integer', 'min:0'],
            'updatedAt' => ['required', 'integer', 'min:0'],
            'deletedAt' => ['nullable', 'integer', 'min:0'],
        ];

        $rules = [$list => ['present', 'array', 'list', 'max:500']];
        foreach ($fields as $field => $fieldRules) {
            $rules["$list.*.$field"] = $fieldRules;
        }

        return $rules;
    }

    /**
     * @return array<string, list<string>>
     */
    private function moneyRules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1', 'max:'.self::MAX_AMOUNT],
            'note' => ['nullable', 'string', 'max:255'],
            'date' => ['required', 'date_format:Y-m-d'],
        ];
    }
}

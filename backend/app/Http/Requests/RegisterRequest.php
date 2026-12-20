<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'shop_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'regex:/^01[3-9]\d{8}$/D', 'unique:users'],
            'pin' => ['required', 'string', 'regex:/^\d{6}$/D'],
        ];
    }
}

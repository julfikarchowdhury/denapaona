<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'shop_name' => $request->validated('shop_name'),
            'phone' => $request->validated('phone'),
            'password' => $request->validated('pin'),
        ]);

        return $this->session($user, 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::firstWhere('phone', $request->validated('phone'));

        if (! $user || ! Hash::check($request->validated('pin'), $user->password)) {
            throw ValidationException::withMessages(['phone' => 'The phone number or PIN is incorrect.']);
        }

        // One shop uses one phone, so a new login signs out the previous phone.
        $user->tokens()->delete();

        return $this->session($user);
    }

    public function logout(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    private function session(User $user, int $status = 200): JsonResponse
    {
        return response()->json([
            'token' => $user->createToken('phone')->plainTextToken,
            'user' => $user->only('id', 'shop_name', 'phone'),
        ], $status);
    }
}

<?php

namespace App\Http\Controllers;

use App\Http\Requests\SyncLedgerRequest;
use App\Services\LedgerSync;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class LedgerController extends Controller
{
    public function __construct(private readonly LedgerSync $ledger) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->ledger->all($request->user()));
    }

    public function sync(SyncLedgerRequest $request): Response
    {
        $this->ledger->save($request->user(), $request->validated());

        return response()->noContent();
    }
}

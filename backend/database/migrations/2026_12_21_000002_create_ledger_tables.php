<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('parties', function (Blueprint $table) {
            $this->syncColumns($table);
            $table->string('type', 10);
            $table->string('name', 100);
            $table->string('phone', 11);
        });

        Schema::create('entries', function (Blueprint $table) {
            $this->syncColumns($table);
            $table->uuid('party_id');
            $table->string('type', 10);
            $this->moneyColumns($table);
            $table->foreign(['user_id', 'party_id'])->references(['user_id', 'id'])->on('parties');
        });

        Schema::create('cash_entries', function (Blueprint $table) {
            $this->syncColumns($table);
            $table->string('type', 10);
            $this->moneyColumns($table);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cash_entries');
        Schema::dropIfExists('entries');
        Schema::dropIfExists('parties');
    }

    /**
     * IDs and times come from the phone. The key includes the user, so one shop
     * can never read or overwrite a record of another by sending its ID.
     */
    private function syncColumns(Blueprint $table): void
    {
        $table->foreignId('user_id')->constrained()->cascadeOnDelete();
        $table->uuid('id');
        $table->unsignedBigInteger('created_at')->comment('Phone time in milliseconds');
        $table->unsignedBigInteger('updated_at')->comment('Phone time in milliseconds');
        $table->unsignedBigInteger('deleted_at')->nullable()->comment('Phone time in milliseconds');
        $table->primary(['user_id', 'id']);
    }

    private function moneyColumns(Blueprint $table): void
    {
        $table->unsignedBigInteger('amount')->comment('Poisha');
        $table->string('note');
        $table->date('date');
    }
};

<?php

namespace App\Services\Payments;

use App\Contracts\PaymentGatewayInterface;
use App\Services\Payments\Drivers\SimulatorDriver;
use App\Services\Payments\Drivers\StripeDriver;
use Illuminate\Support\Manager;

class PaymentGatewayManager extends Manager
{
    /**
     * Get the default payment driver name.
     */
    public function getDefaultDriver(): string
    {
        if (app()->environment('testing') || config('payments.simulator_enabled', false)) {
            return config('payments.default', 'simulator');
        }

        return config('payments.default', 'stripe');
    }

    /**
     * Create the deterministic local simulator driver instance.
     */
    public function createSimulatorDriver(): PaymentGatewayInterface
    {
        return $this->container->make(SimulatorDriver::class);
    }

    /**
     * Create the Stripe driver instance.
     */
    public function createStripeDriver(): PaymentGatewayInterface
    {
        return $this->container->make(StripeDriver::class);
    }
}

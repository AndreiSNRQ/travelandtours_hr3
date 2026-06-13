<?php

namespace App\Events;

use App\Models\AuditTrail;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AuditTrailCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $auditTrail;

    /**
     * Create a new event instance.
     */
    public function __construct(AuditTrail $auditTrail)
    {
        $this->auditTrail = $auditTrail;
    }

    /**
     * Get the channels the event should broadcast on.
     */
    public function broadcastOn(): array
    {
        return [
            new Channel('audit-trail')
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'AuditTrailCreated';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->auditTrail->id,
            'user_code' => $this->auditTrail->user_code,
            'user_name' => $this->auditTrail->user_name,
            'action' => $this->auditTrail->action,
            'model' => $this->auditTrail->model,
            'model_id' => $this->auditTrail->model_id,
            'description' => $this->auditTrail->description,
            'created_at' => $this->auditTrail->created_at->toISOString(),
            'formatted_time' => $this->auditTrail->created_at->diffForHumans(),
        ];
    }
}

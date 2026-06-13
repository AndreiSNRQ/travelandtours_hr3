<?php

namespace App\Services;

use App\Models\AuditTrail;
use App\Events\AuditTrailCreated;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

class AuditTrailService
{
    /**
     * Log an audit trail entry
     *
     * @param string $action - created, updated, deleted, approved, rejected, etc.
     * @param string $model - Model class name or readable name
     * @param mixed $modelId - ID of the affected record
     * @param string $description - Human-readable description
     * @param array|null $oldValues - Previous values
     * @param array|null $newValues - New values
     * @param string|null $userCode - Override user code (defaults to authenticated user)
     * @return AuditTrail
     */
    public static function log(
        string $action,
        string $model,
        $modelId = null,
        string $description = '',
        ?array $oldValues = null,
        ?array $newValues = null,
        ?string $userCode = null
    ): AuditTrail {
        try {
            // Get user information
            $user = auth()->guard('sanctum')->user() ?? auth()->user();
            $employeeCode = $userCode ?? ($user->employee_code ?? null);
            $userName = $user ? ($user->first_name . ' ' . $user->last_name) : 'System';

            // Create audit trail record
            $audit = AuditTrail::create([
                'user_code' => $employeeCode,
                'user_name' => $userName,
                'action' => $action,
                'model' => $model,
                'model_id' => $modelId,
                'description' => $description,
                'old_values' => $oldValues,
                'new_values' => $newValues,
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);

            // Broadcast the audit trail event
            try {
                broadcast(new AuditTrailCreated($audit))->toOthers();
            } catch (\Exception $e) {
                // Log broadcast error but don't fail the audit trail creation
                Log::warning('Failed to broadcast audit trail event: ' . $e->getMessage());
            }

            return $audit;
        } catch (\Exception $e) {
            // Log the error but don't fail the main operation
            Log::error('Failed to create audit trail: ' . $e->getMessage());
            
            // Return a dummy audit trail object
            $audit = new AuditTrail();
            $audit->id = 0;
            $audit->description = $description;
            return $audit;
        }
    }

    /**
     * Log model created action
     */
    public static function logCreated(string $model, $modelId, string $description, array $values = [])
    {
        return self::log('created', $model, $modelId, $description, null, $values);
    }

    /**
     * Log model updated action
     */
    public static function logUpdated(string $model, $modelId, string $description, array $oldValues, array $newValues)
    {
        return self::log('updated', $model, $modelId, $description, $oldValues, $newValues);
    }

    /**
     * Log model deleted action
     */
    public static function logDeleted(string $model, $modelId, string $description, array $oldValues = [])
    {
        return self::log('deleted', $model, $modelId, $description, $oldValues, null);
    }

    /**
     * Log approval action
     */
    public static function logApproved(string $model, $modelId, string $description)
    {
        return self::log('approved', $model, $modelId, $description);
    }

    /**
     * Log rejection action
     */
    public static function logRejected(string $model, $modelId, string $description, ?string $reason = null)
    {
        $fullDescription = $description;
        if ($reason) {
            $fullDescription .= " - Reason: {$reason}";
        }
        return self::log('rejected', $model, $modelId, $fullDescription);
    }

    /**
     * Get recent audit trails
     */
    public static function getRecent($limit = 50)
    {
        return AuditTrail::with('user')->recent($limit)->get();
    }

    /**
     * Get audit trails for a specific model
     */
    public static function getForModel(string $model, $modelId = null)
    {
        return AuditTrail::with('user')->forModel($model, $modelId)->recent()->get();
    }

    /**
     * Get audit trails by user
     */
    public static function getByUser(string $userCode, $limit = 50)
    {
        return AuditTrail::with('user')->byUser($userCode)->recent($limit)->get();
    }
}

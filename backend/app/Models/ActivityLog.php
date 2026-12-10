<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use LogicException;

// Audit history. A log row can be added, never changed or deleted.
class ActivityLog extends Model
{
    public const UPDATED_AT = null;   // the table has created_at only

    protected $fillable = [
        'user_id', 'action', 'description', 'subject_type', 'subject_id',
        'subject_label', 'properties', 'ip_address',
    ];

    // Readable names for the filter on the logs page
    public const ACTIONS = [
        'admin.created'         => 'Admin account created',
        'user.updated'          => 'Account details changed',
        'user.role_changed'     => 'Role changed',
        'user.activated'        => 'Account activated',
        'user.deactivated'      => 'Account deactivated',
        'user.password_reset'   => 'Password reset',
        'school.updated'        => 'School information updated',
        'school.logo_updated'   => 'School logo changed',
        'session.created'       => 'Academic session added',
        'session.updated'       => 'Academic session edited',
        'session.current_changed' => 'Current session changed',
        'system.super_admin'    => 'Super Admin set up (terminal)',
    ];

    protected function casts(): array
    {
        return [
            'properties' => 'array',
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        // Audit history is read-only: block every update and delete, wherever it comes from
        static::updating(function () {
            throw new LogicException('Activity logs cannot be changed.');
        });
        static::deleting(function () {
            throw new LogicException('Activity logs cannot be deleted.');
        });
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // One line to record an action from a controller.
    // Never pass passwords or tokens in $properties.
    public static function record(
        ?Request $request,
        string $action,
        string $description,
        ?Model $subject = null,
        ?string $subjectLabel = null,
        array $properties = [],
    ): self {
        return static::create([
            'user_id'       => $request?->user()?->id,
            'action'        => $action,
            'description'   => mb_substr($description, 0, 255),
            'subject_type'  => $subject ? class_basename($subject) : null,
            'subject_id'    => $subject?->getKey(),
            'subject_label' => $subjectLabel ? mb_substr($subjectLabel, 0, 150) : null,
            'properties'    => $properties ?: null,
            'ip_address'    => $request?->ip(),
        ]);
    }
}

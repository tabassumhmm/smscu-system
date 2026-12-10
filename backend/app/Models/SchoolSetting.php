<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

// The school's public information. The table holds a single row.
class SchoolSetting extends Model
{
    protected $fillable = [
        'name', 'name_bn', 'address', 'address_bn', 'contact_number',
        'email', 'website_url', 'description', 'logo_path', 'updated_by',
    ];

    // Used until the System Admin saves the settings for the first time
    // (the same facts the public website already shows).
    public const DEFAULTS = [
        'name'           => 'Shahid Model School & College',
        'name_bn'        => 'শহীদ মডেল স্কুল এন্ড কলেজ',
        'address'        => 'Kamarpara, Turag, Uttara, Dhaka',
        'address_bn'     => 'কামারপাড়া, তুরাগ, উত্তরা, ঢাকা',
        'contact_number' => '01309-136253, 01712-638307',
        'email'          => null,
        'website_url'    => null,
        'description'    => null,
        'logo_path'      => null,
    ];

    // The saved row, or an unsaved one filled with the defaults. Never creates or overwrites anything.
    public static function current(): self
    {
        return static::query()->orderBy('id')->first() ?? new static(self::DEFAULTS);
    }

    public function updatedBy()
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    // Relative URL, so it works through the Vite proxy and on the server alike
    public function logoUrl(): ?string
    {
        return $this->logo_path && Storage::disk('public')->exists($this->logo_path)
            ? '/storage/' . $this->logo_path
            : null;
    }

    // What the website and portal may show (public information only)
    public function toPublicArray(): array
    {
        return [
            'name'           => $this->name,
            'name_bn'        => $this->name_bn,
            'address'        => $this->address,
            'address_bn'     => $this->address_bn,
            'contact_number' => $this->contact_number,
            'email'          => $this->email,
            'website_url'    => $this->website_url,
            'description'    => $this->description,
            'logo_url'       => $this->logoUrl(),
        ];
    }
}

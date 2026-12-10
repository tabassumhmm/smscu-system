<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Section extends Model
{
    protected $fillable = ['school_class_id', 'name'];

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }
}

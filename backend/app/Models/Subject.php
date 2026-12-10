<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Subject extends Model
{
    protected $fillable = ['school_class_id', 'name', 'name_bn', 'code'];

    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class);
    }
}

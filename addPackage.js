const mongoose = require('mongoose');

// Package Schema
const packageSchema = new mongoose.Schema({
    packageName: {
        type: String,
        required: true
    },
    packageType: {
        type: String,
        required: false   // Optional
    },
    packageLocation: {
        type: String,
        required: false
    },
    packagePrice: {
        type: Number,
        required: false
    },
    video:{
       type:String,
       require:true
    },
    packageDescription: {
        type: String,
        required: false
    }
});

// Model
const Package = mongoose.model("Package", packageSchema);

module.exports = Package;

const mongoose = require('mongoose');
const { type } = require('os');
const regSchema= mongoose.Schema({
    fullname:{
        type:String,
        require:true
    },
    email:{
       type:String,
       require:true
    },
    mobile:{
       type:String,
       require:true
    },
    password:{
        type:String,
        require:true
    },
    cpassword:{
        type:String,
        require:true
    }
})

const register = mongoose.model("register",regSchema);

module.exports=register;
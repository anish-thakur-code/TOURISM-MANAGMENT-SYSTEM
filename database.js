const mongoose = require('mongoose');

mongoose.connect("mongodb://localhost:27017/SAFAR");

const db = mongoose.connection

db.on('connected',(err)=>{
    if(err){
        console.log("database is not created");
    }
    else{
        console.log("Database is connected successfully");
    }
})

module.exports=db;
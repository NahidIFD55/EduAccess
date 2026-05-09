const mongoose = require('mongoose');

const uri = "mongodb://1001235_db_user:dKoeQfTfKD5QTeqt@ac-jnjmlxk-shard-00-00.ryiokgr.mongodb.net:27017,ac-jnjmlxk-shard-00-01.ryiokgr.mongodb.net:27017,ac-jnjmlxk-shard-00-02.ryiokgr.mongodb.net:27017/EduAccessWebsite?ssl=true&replicaSet=atlas-7f0aje-shard-0&authSource=admin&retryWrites=true&w=majority";

mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log("Connected successfully!");
    process.exit(0);
  })
  .catch(err => {
    console.error("Connection error:", err.message);
    if (err.cause) {
      console.error("Cause:", err.cause.message);
    }
    process.exit(1);
  });

const express = require("express");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const router = express.Router();

// Login
router.post("/login", async (req,res)=>{
  try {
    const {email,password} = req.body;
    const user = await User.findOne({email});
    if(!user) return res.status(400).json({msg:"Invalid email"});
    
    const isMatch = await bcrypt.compare(password, user.password);
    if(!isMatch) return res.status(400).json({msg:"Invalid password"});
    
    res.json({success:true, user: {email: user.email, name: user.name}});
  } catch(err) {
    res.status(500).json({msg: err.message});
  }
});

// Register (optional)
router.post("/register", async (req,res)=>{
  try{
    const {email,password,name} = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({email,password:hashedPassword,name});
    await newUser.save();
    res.json({success:true, user:newUser});
  } catch(err){
    res.status(500).json({msg: err.message});
  }
});

module.exports = router;

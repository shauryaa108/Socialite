import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required:true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true
    },
    email: {
        type: String,
        required:true,
        unique: true,
    },
    fullName: { maxlength: 80,
        type: String,
        required:true,
        trim: true,
        index: true
    },
    avatar: {
        type: String,
        required:true,
    },
    coverImage: {
        type: String,
    },
    password: {
        type: String, 
        required:true,
    },
    refreshtoken: {
        type: String, 
    },
    watchHistory: [{
        type : mongoose.Types.ObjectId,
        ref: "Video"
    }]
},{timestamps:true})

userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generate_access_token = function(){
    return  jwt.sign({
        _id : this._id,
        username : this.username,
        email: this.email,
        fullName: this.fullName
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
        expiresIn: process.env.ACCESS_TOKEN_EXPIRE
    }
)
}

userSchema.methods.generate_refresh_token =  function(){
    return jwt.sign({
        _id : this._id
    },
    process.env.REFRESH_TOKEN_SECRET,
    {
        expiresIn: process.env.REFRESH_TOKEN_EXPIRE
    }
)
}

export const User = mongoose.model("User", userSchema)

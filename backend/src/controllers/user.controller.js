import { HandleAsync } from "../utils/HandleAsync.js";
import mongoose from "mongoose";
import {ApiError} from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import {uploadOnCloudinary} from "../utils/cloudinary.js";
import {ApiResponse} from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import deletefromcloudinary from "../utils/deletefromcloudinary.js";

const generateAccessAndRefereshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accesstoken = user.generate_access_token()
        const refreshtoken = user.generate_refresh_token()

        user.refreshtoken = refreshtoken
        await user.save({ validateBeforeSave: false })

        return {accesstoken, refreshtoken}

    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating referesh and access token")
    }
}

const registerUser = HandleAsync(async (req, res)=>{
    const {fullName, email, password, username} = req.body
    if(!email || !password){
        return res.status(400).json({
            message: "Both credentials aren't provided"
        })
    }

    if([fullName, email, password, username].some((field) => field?.trim() === "")){
        throw new ApiError(400, "all the fields are required")
    }
    if(![fullName, username, email, password].every((v) => typeof v === "string" && v.trim())) throw new ApiError(400, "All fields are required")
    if(!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) throw new ApiError(400, "Username: 3-30 letters, numbers, dots or underscores")
    if(!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, "Enter a valid email")
    if(password.length < 6) throw new ApiError(400, "Password needs at least 6 characters")
    const alreadyExist = await User.findOne({
        $or : [{ username }, { email }]
    })
    if(alreadyExist){
        throw new ApiError(409, "User Already exist")
    }
    const avatarFilePath = req.files?.avatar?.[0]?.path
    let coverImagePath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length > 0){
        coverImagePath = req.files.coverImage[0].path
    }

    if(!avatarFilePath){
        throw new ApiError(400, "Didn't recieved avatar, kindly fill the mandatory field")
    }

    const avatar =  await uploadOnCloudinary(avatarFilePath)
    if(!avatar){
        throw new ApiError(500, "wasn't able to upload avatar")
    }
    const coverImage = await uploadOnCloudinary(coverImagePath)

    const user = new User({
        fullName,
        email,
        username: username.toLowerCase(),
        avatar : avatar.url,
        coverImage: coverImage?.url || "",
        password
    })
    await user.save()
    const registeredUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )
    if(!registeredUser){
        throw new ApiError(500, "Something went wrong while registering user")
    }
    return res.status(200).json(
        new ApiResponse(200, registeredUser, "User created succesfully")
    )
})

const loginUser = HandleAsync(async (req, res) => {

    const {username, email, password} = req.body
    if(!username && !email){
        throw new ApiError(404, "Both username and password required")
    }
    const user = await User.findOne({
        $or: [{username}, {email}]
    })
    if(!user){
        throw new ApiError(404, "User does not exist")
    }
    const isPasswordValid = await user.isPasswordCorrect(password)
    if(!isPasswordValid){
        throw new ApiError(404, "wrong user password")
    }

    const {accesstoken , refreshtoken} = await generateAccessAndRefereshTokens(user?._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshtoken")

    if(!loggedInUser){
        throw new ApiError(404, "User isn't logged in")
    }

    const options = {
        httpOnly: true,
        secure:true
    }

    return res
    .status(200)
    .cookie("accesstoken", accesstoken, options)
    .cookie("refreshtoken", refreshtoken, options)
    .json(
        new ApiResponse(
            200,
            {
                user: loggedInUser, accesstoken, refreshtoken
            },
            "User Logged in successfully"
        )
    )

})

const loggedout = HandleAsync(async (req, res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshtoken: 1
            }
        },
        {
            new: true
        }
    )
    const options = {
        httpOnly: true,
        secure: true
    }

    return res.status(200).clearCookie( "accesstoken" , options)
    .clearCookie( "refreshtoken" , options).json(
        new ApiResponse(
            200,
            {},
            "User logged out successfully"
        )
    )
})

const refreshAccessToken = HandleAsync(async (req, res)=>{
    const incomingRefreshToken = req.cookies.refreshtoken || req.body.refreshtoken
    if(!incomingRefreshToken){
        throw new ApiError(401, "invalid refresh token")
    }
    try {
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
    
        const user = await User.findById(decodedToken?._id)
    
        if(!user){
            throw new ApiError(400, "Token expired or used")
        }
    
        if(incomingRefreshToken !== user.refreshtoken){
            throw new ApiError(404, "This token was invalid")
        }
        const {accesstoken, refreshtoken: newRefreshToken} = await generateAccessAndRefereshTokens(decodedToken?._id)
    
        const option = {
            httpOnly: true,
            secure: true
        }
    
        return res
        .status(200)
        .cookie("accesstoken", accesstoken , option)
        .cookie("refreshtoken", newRefreshToken, option)
        .json(
            new ApiResponse(
                200,
                {accesstoken, refreshtoken: newRefreshToken},
                "access token is refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(400, error?.message || "Invalid refresh token")
    }
})

const changeCurrentPassword = HandleAsync( async (req , res) => {
    const {oldPassword, newPassword} = req.body
    const user = await User.findById(req.user?._id).select("+password")
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)
    if(!isPasswordCorrect){
        throw new ApiError(400, "WRONG PASSWORD")
    }
    if(typeof newPassword !== "string" || newPassword.length < 6) throw new ApiError(400, "New password needs at least 6 characters")
    user.password = newPassword
    await user.save()

    return res
    .status(200)
    .json(new ApiResponse(200, {}, "password changed successfully"))

})

const getCurrentUser = HandleAsync(async (req, res) => {
    const user = await User.findById(req.user._id)
        .select("-password -refreshToken");
    return res
    .status(200)
    .json(new ApiResponse(
        200, 
        req.user, 
        "user fetched successfully !!"
    ))
})

const updateAccountDetails = HandleAsync(async (req, res) => {
    const {newfullname, newemail} = req.body
    const updatedfields = {}
    if(newfullname){
        updatedfields.fullName = newfullname;
    }
    if(newemail){
        updatedfields.email = newemail;
    }
    const user = await User.findByIdAndUpdate(req.user?._id, {
        $set: updatedfields  
    },
    {new : true, runValidators : true}
    ).select("-password -refreshtoken")

    return res.status(200).json(
        new ApiResponse(200, user, "account details updated successfully")
    )
})

const updateUserAvatar = HandleAsync(async (req, res)=>{
    const localavatarpath = req.file?.path
    if(!localavatarpath){
        throw new ApiError(400, {} , "Missing avatar, kindly send it back")
    }
    const avatar = await uploadOnCloudinary(localavatarpath)

    if(!avatar.url){
        throw new ApiError(400, {} , "There is a problem in uplaoding the find to cloudinary")
    }

    await deletefromcloudinary(req.user.avatar)
    const user = await User.findByIdAndUpdate(req.user?._id, {
        $set : 
            {
                avatar : avatar.url
            },
        },
        {   
            new : true
        }
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200, user, "avatar file updated")
    )
})

const updateUserCoverImage = HandleAsync(async (req, res) => {
    const coverimagepath = req.file?.path
    if(!coverimagepath){
        throw new  ApiError(400, {} , "can't get the cover image path")
    }

    const existingUser = await User.findById(req.user?._id)

    if(!existingUser){
        throw new ApiError(400, {} , "can't get the user to update the cover iamge")
    }
    
    const coverImage = await uploadOnCloudinary(coverimagepath)
    if(!coverImage || !coverImage.url){
        throw new ApiError(400, {} , "Unable to upload cover image on cloudinary")
    }

    if(existingUser.coverImage){
        await deletefromcloudinary(existingUser.coverImage)
    }

    const user = await User.findByIdAndUpdate(req.user?._id, {
        $set : {
            coverImage : coverImage.url
        },
    },
        {new : true}
    ).select("-password")

    if(!user){
        throw new ApiError(400, {} , "problem in updating the database during cover image upload")
    }

    return res.status(200).json(
        new ApiResponse(200, {user}, "uploaded new cover image successfully")
    )
})

const getUserChannelProfile =HandleAsync(async (req, res) => {
    const {username} = req.params
    if(!username?.trim()){
        throw new ApiError(400, {}, "something went wrong in fetching the channel details")
    }
    const channel = await User.aggregate([
        {
            $match : {
                username : username?.toLowerCase()
            }
        },
        {
            $lookup : {
                from : "subscriptions",
                localField : "_id",
                foreignField: "channel" ,
                as : "subscribers"
            }
        },
        {
            $lookup : {
                from : "subscriptions",
                localField : "_id",
                foreignField: "subscriber" ,
                as : "subscribedTo"
            }
        },
        {
            $addFields : {
                subscribersCount : {
                    $size : "$subscribers"
                },
                channelsubscribedToCount : {
                    $size : "$subscribedTo"
                },
                isSubscribed : {
                    $cond : {
                        if : {$in : [req.user?._id ?? null, "$subscribers.subscriber"]},
                        then : true,
                        else : false
                    }
                }
            }
        },
        {
            $project : {
                fullName : 1,
                avatar : 1,
                coverImage : 1,
                username : 1,
                subscribersCount : 1,
                channelsubscribedToCount : 1,
                isSubscribed : 1
            }
        }
    ])
    if(!channel?.length){
        throw new ApiError(404, {} , "channel not found")
    }
    return res.status(200).json(new ApiResponse(200, channel[0], "channel details fetched successfully"))
})

const getWatchHistory = HandleAsync(async (req, res) => {
    const user = await User.aggregate([
        {
            $match : {
                _id : new mongoose.Types.ObjectId(req.user._id)
            }
        },
        {
            $lookup : {
                from : "videos",
                localField : "watchHistory",
                foreignField: "_id",
                as : "watchHistory",
                pipeline: [
                    {
                        $lookup : {
                            from : "users",
                            localField : "owner",
                            foreignField : "_id",
                            as : "owner",
                            pipeline : [
                                {
                                    $project : {
                                        username : 1,
                                        fullName : 1,
                                        avatar : 1
                                    }
                                }
                            ]
                        }
                    }, 
                    {
                        $addFields : {
                            owner : {
                                $first : "$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])

    return res
    .status(200)
    .json(new ApiResponse(
                            200,
                            [...new Set((await User.findById(req.user._id)).watchHistory.map(String))].map((id) => user[0].watchHistory.find((v) => String(v._id) === id)).filter((v) => v?.isPublished),
                            "User watch history fetched successfully"
                        )
        )
})

export {
    registerUser,
    loginUser,
    loggedout,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
}

export const addToHistory = HandleAsync(async (req, res) => {
    const { videoId } = req.params
    if(!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id")
    const id = new mongoose.Types.ObjectId(videoId)
    const others = { $filter: { input: { $ifNull: ["$watchHistory", []] }, cond: { $ne: ["$$this", id] } } }
    await User.updateOne(
        { _id: req.user._id },
        [{ $set: { watchHistory: { $slice: [{ $concatArrays: [[id], others] }, 50] } } }],
        { updatePipeline: true }
    )
    return res.status(200).json(new ApiResponse(200, {}, "Saved to history"))
})

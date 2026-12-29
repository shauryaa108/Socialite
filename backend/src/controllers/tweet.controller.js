import { paging, withLikes } from "../utils/query.js"
import { Subscription } from "../models/subscription.model.js"
import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.model.js"
import {User} from "../models/user.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {HandleAsync} from "../utils/HandleAsync.js"

const checkTweetOwnership = async (tweetId, userId) => {
    const tweet = await Tweet.findById(tweetId);

    if (!tweet) {
        throw new ApiError(404, "tweet not found");
    }

    if (tweet.owner.toString() !== userId.toString()) {
        throw new ApiError(403, "You are not authorized to modify this tweet");
    }

    return tweet;
};

const createTweet = HandleAsync(async (req, res) => {
    const {content} = req.body
    if (!content?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }
    const userId = req.user?._id
    if(!isValidObjectId(userId)){
        throw new ApiError(400, "invalid user id")
    }
    const tweet = await Tweet.create({
        owner : userId,
        content : content
    })
    if(!tweet){
        throw new ApiError(400, "Tweet can not be published")
    }
    return res.status(201).json(
        new ApiResponse(201, tweet, "Tweet published successfully")
    )
})

const getUserTweets = HandleAsync(async (req, res) => {
    const {userId} = req.params
    if(!isValidObjectId(userId)) throw new ApiError(400, "invalid user id")
    const { skip, limit } = paging(req)
    const tweets = await Tweet.find({ owner: userId }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean()
    return res.status(200).json(new ApiResponse(200, await withLikes(tweets, "tweet", req.user._id), "All tweets fetched"))
})

const getFeed = HandleAsync(async (req, res) => {
    const channels = await Subscription.find({ subscriber: req.user._id }).distinct("channel")
    const { skip, limit } = paging(req)
    const tweets = await Tweet.find({ owner: { $in: [req.user._id, ...channels] } })
        .sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).populate("owner", "username avatar").lean()
    return res.status(200).json(new ApiResponse(200, await withLikes(tweets, "tweet", req.user._id), "Feed fetched"))
})

const updateTweet = HandleAsync(async (req, res) => {
    const {tweetId} = req.params
    const {content} = req.body
    if (!content?.trim()) {
        throw new ApiError(400, "Tweet content is required");
    }
    const userId = req.user?._id
    if(!isValidObjectId(userId)){
        throw new ApiError(400, "invalid user id")
    }
    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "invalid tweet id")
    }
    await checkTweetOwnership(tweetId, userId)
    const updateResults = await Tweet.findByIdAndUpdate(
        tweetId, 
        {
            $set:{
                content
            }
        },
        {
            new : true, runValidators : true
        }
    )
    return res.status(200).json(
        new ApiResponse(200, updateResults, "Tweet updated successfully")
    )

})

const deleteTweet = HandleAsync(async (req, res) => {
    const {tweetId} = req.params
    const userId = req.user?._id
    if(!isValidObjectId(userId)){
        throw new ApiError(400, "invalid user id")
    }
    if(!isValidObjectId(tweetId)){
        throw new ApiError(400, "invalid tweet id")
    }
    await checkTweetOwnership(tweetId, userId)
    const deletedResults = await Tweet.findByIdAndDelete(tweetId)
    if(!deletedResults){
        throw new ApiError(404, "Tweet doesn't exists")
    }
    return res.status(200).json(
        new ApiResponse(200, {}, "Tweet delete successful")
    )
})

export {
    createTweet,
    getFeed,
    getUserTweets,
    updateTweet,
    deleteTweet
}

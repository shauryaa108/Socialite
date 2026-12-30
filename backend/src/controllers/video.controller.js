import { withLikes } from "../utils/query.js"
import { Comment } from "../models/comment.model.js"
import { Like } from "../models/like.model.js"
import { Playlist } from "../models/playlist.model.js"
import { User } from "../models/user.model.js"
import { ApiError } from "../utils/ApiError.js";
import { HandleAsync } from "../utils/HandleAsync.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { Video } from "../models/video.model.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import mongoose from "mongoose";
import deletefromcloudinary from "../utils/deletefromcloudinary.js";
import { redis } from "../utils/redis_config.js"
import { generateVideoKey } from "../utils/videoCachekey.js"
import { getkeyandset, invalidateVideoLists, invalidateStats } from "../utils/redis.js"
// import { performance } from "node:perf_hooks"; - added for benchmarking only

const getAllVideos = HandleAsync(async (req, res) => {
    // added for becnhmarking
    // const startTime = performance.now();
    const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query
    
    if(userId && !mongoose.isValidObjectId(userId)) throw new ApiError(400, "Invalid user id")

    const size = Math.min(Math.max(parseInt(limit) || 10, 1), 50)
    const pageNo = Math.max(parseInt(page) || 1, 1)
    const isOwner = Boolean(
        userId && String(req.user?._id) === String(userId)
    );
    const filter = {
        ...(!isOwner && { isPublished: true }),
        ...(userId && { owner: userId }),
        ...(query && {
            title : {$regex : String(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options : "i"},
        }),
        
    }

    const sortOptions = {}
    if(["createdAt", "views", "duration", "title"].includes(sortBy)){
        sortOptions[sortBy] = sortType === "asc" ? 1 : -1
    }

    let version = "0";

    try {
        version = await redis.get("videos:list:version") || "1";
    } catch (error) {
        console.error("Redis version fetch failed:", error.message);
    }
    const cacheKey = generateVideoKey({
        version,
        pageNo,
        size,
        query: query || "",
        sortOptions,
        userId: userId || "all",
        access: isOwner ? "owner" : "public"
    });
    const videos = await getkeyandset(
                    cacheKey, 
                    async()=>{
                        return await Video.find(filter)
                        .sort(sortOptions)
                        .skip((pageNo - 1) * size)
                        .limit(size)
                        .populate("owner", "username avatar")
                    }, 
                    300)
    // snippet used for caching benchmarking
    // const videos = process.env.BENCHMARK_BYPASS_CACHE === "true"
    // ? await fetchVideosFromMongo()
    // : await getkeyandset(cacheKey, fetchVideosFromMongo, 300);
    // const endTime = performance.now();
    // console.log(
    //     `GET ALL VIDEOS TOTAL TIME: ${(endTime - startTime).toFixed(2)} ms`
    // );


    return res.status(200).json(new ApiResponse(200, videos , "All videos fetched successfully"))

})

const publishAvideo = HandleAsync(async (req, res) => {
    const {title, description} = req.body
    if(!title || !description){
        throw new ApiError(400, {} , "need title, thumbnail and description")
    }

    
    const videoFile = req.files?.videoFile?.[0];
    
    if(!videoFile){
        throw new ApiError(400, {} , "need video")
    }
    const uploadVideo = await uploadOnCloudinary(videoFile.path)
    
    if(!uploadVideo || !uploadVideo.secure_url){
        throw new ApiError(400, {} , "video upload on cloudinary failed")
    }
    const thumbnail = req.files?.thumbnail?.[0];
    if(!thumbnail){
        throw new ApiError(400, {}, "need thumbnail")
    }

    const uploadThumbnail = await uploadOnCloudinary(thumbnail.path)
    
    if(!uploadThumbnail || !uploadThumbnail.secure_url){
        throw new ApiError(400, {} , "Thumbnail upload on cloudinary failed")
    }

    const video = await Video.create(
        {
            title,
            description,
            thumbnail : uploadThumbnail.secure_url,
            videoUrl : uploadVideo.secure_url,
            duration : uploadVideo.duration || 0,
            owner : req.user?._id
    }
    )
    await invalidateVideoLists();
    await invalidateStats();
    return res
    .status(200)
    .json(new ApiResponse(200, video , "video uploaded successfully"))

})

const getVideoById = HandleAsync(async (req, res) => {
    const { videoId } = req.params
    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, {} , "Invalid video id")
    }
    const video = await Video.findOne({ _id: videoId, $or: [{ isPublished: true }, ...(req.user ? [{ owner: req.user._id }] : [])] }).populate("owner", "username avatar")
    if(!video){
        throw new ApiError(404, {} , "Video can't be fetched")
    }
    return res.status(200).json(new ApiResponse(200, (await withLikes([video.toObject()], "video", req.user?._id))[0], "video fetched successfully"))
})

const addView = HandleAsync(async (req, res) => {
    const { videoId } = req.params
    if(!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id")
    await Video.updateOne({ _id: videoId, isPublished: true }, { $inc: { views: 1 } })
    return res.status(200).json(new ApiResponse(200, {}, "View counted"))
})

const updateVideo = HandleAsync(async (req, res) => {
    const { videoId } = req.params
    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, {} , "Wrong/invalid video id")
    }
    const existingVideo = await Video.findById(videoId);

    if(!existingVideo){
        throw new ApiError(404, {}, "Video doesn't exists")
    }

    if(!existingVideo.owner.equals(req.user._id)){
        throw new ApiError(403, "Unauthorized");
    }
    const {newTitle, newDescription} = req.body
    const newThumbnailPath = req.file?.path
    let updatedthumbnail = null
    if(newThumbnailPath){
        updatedthumbnail = await uploadOnCloudinary(newThumbnailPath)
    }
    if(newThumbnailPath && !updatedthumbnail){
        throw new ApiError(400, {}, "Thumbnail upload failed")
    }
    const updateFields = {
        ...(newTitle && {title : newTitle}),
        ...(newDescription && {description : newDescription}),
        ...(updatedthumbnail && {
    thumbnail: updatedthumbnail.secure_url
})
    }
    if(Object.keys(updateFields).length === 0 ){
        throw new ApiError(400, {}, "There is nothing we can do [update] haha")
    }
    const video = await Video.findByIdAndUpdate(videoId, 
        {
            $set : updateFields
        },
        {new : true, runValidators : true},
    )
    if(!video){
        throw new ApiError(400, {} , "Unable to update the video")
    }
    await invalidateVideoLists();
    return res.status(200).json(new ApiResponse(200, video , "Video updated successfully"))
})

const deleteVideo = HandleAsync(async (req, res) => {
    const { videoId } = req.params
    if(!mongoose.Types.ObjectId.isValid(videoId)){
        throw new ApiError(400, {} , "invalid video id")
    }
    const userId = req.user?._id
    if(!userId){
        throw new ApiError(403 , {} , "unverified user action")
    }
    const existingVideo = await Video.findById(videoId)
    if(!existingVideo){
        throw new ApiError(404 , {} , "video can't be fetched to perform the delete action")
    }
    if(!existingVideo.owner.equals(userId)){
        throw new ApiError(403 , {} , "you don't have the access to delete this video")
    }
    const deletedVideo = await Video.findByIdAndDelete(videoId)
    if(!deletedVideo){
        throw new ApiError(404 , {} , "video doesn't exist in the database")
    }
    await invalidateVideoLists();
    await invalidateStats();
    const commentIds = await Comment.find({ video: videoId }).distinct("_id")
    await Promise.all([
        Like.deleteMany({ $or: [{ video: videoId }, { comment: { $in: commentIds } }] }),
        Comment.deleteMany({ video: videoId }),
        Playlist.updateMany({ videos: videoId }, { $pull: { videos: videoId } }),
        User.updateMany({ watchHistory: videoId }, { $pull: { watchHistory: videoId } }),
        deletefromcloudinary(deletedVideo.videoUrl),
        deletefromcloudinary(deletedVideo.thumbnail),
    ])
    return res.status(200).json(new ApiResponse(200, deletedVideo , "video is deleted from the databse successfully"))
})

const toggleUploadStatus = HandleAsync(async (req, res) => {
   const { videoId } = req.params
   if(!videoId){
    throw new ApiError(400 , "can not get the video id or video id not found")
   }
   if(!mongoose.isValidObjectId(videoId)){
    throw new ApiError(400 , "can not get the video id or video id not found")
   }
   const existingVideo = await Video.findById(videoId)
    if(!existingVideo){
        throw new ApiError(404 , {} , "video can't be fetched to perform the delete action")
    }
    if(!existingVideo.owner.equals(req.user._id)){
        throw new ApiError(403 , {} , "you don't have the access to delete this video")
    }
   const toggledVideo = await Video.findOneAndUpdate(
	{
		_id : videoId,
		owner : req.user?._id
	} , [
		{
			$set: {
				isPublished : {$not : "$isPublished"}
			}
		}
	], {new : true, updatePipeline: true}
   )
   if(!toggledVideo){
	throw new ApiError(400 , "video status can't be toggeled")
   }
   await invalidateVideoLists();
   return res.status(200).json(new ApiResponse(200 , toggledVideo , "Video status toggled successfully"))
})

export {
    publishAvideo,
    getAllVideos,
    getVideoById,
    addView,
    updateVideo,
    deleteVideo,
	toggleUploadStatus
}

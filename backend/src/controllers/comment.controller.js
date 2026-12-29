import { paging, withLikes } from "../utils/query.js"
import mongoose from "mongoose"
import {Comment} from "../models/comment.model.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {HandleAsync} from "../utils/HandleAsync.js"

const getVideoComments = HandleAsync(async (req, res) => {
    const {videoId} = req.params

    const comments = await Comment.find({
        video : videoId
    })
    .sort({createdAt : -1})
    .skip(paging(req).skip)
    .limit(paging(req).limit)
    .lean()
    .populate("owner", "username avatar")
    
    return res.status(200).json(
        new ApiResponse(
            200,
            await withLikes(comments, "comment", req.user?._id),
            "All comments fetched successfully"
        )
    )

})

const addComment = HandleAsync(async (req, res) => {
    const {videoId} = req.params
    const userId = req.user?._id
    const { content } = req.body
    if(!content?.trim()){
        throw new ApiError(400, "Comment can not be empty");
    }
    if(!userId){
        throw new ApiError(401, "Unauthorised action");
    }
    const comment = await Comment.create({
        content : content.trim(),
        video : videoId,
        owner : userId
    })
    await comment.populate("owner", "username avatar")
    return res.status(201).json(
        new ApiResponse(201, comment, "commnet posted successfully")
    )
})

const updateComment = HandleAsync(async (req, res) => {
    const {content} = req.body
    const userId = req.user?._id;
    const { commentId } = req.params;

    if (!content?.trim()) {
        throw new ApiError(400, "Comment cannot be empty");
    }

    const comment = await Comment.findById(commentId)

    if(!comment){
        throw new ApiError(404, "Comment not found");
    }

    if(!comment.owner.equals(userId)){
        throw new ApiError(403, "Unauthorised request")
    }
    comment.content = content.trim();
    await comment.save();
    return res.status(200).json(
        new ApiResponse(200, comment, "Comment updated")
    )
})

const deleteComment = HandleAsync(async (req, res) => {
    const {commentId} = req.params
    const userId = req.user?._id
    const comment = await Comment.findById(commentId);
    if(!comment){
        throw new ApiError(404, "Comment not found");
    }
    if(!comment.owner.equals(userId)){
        throw new ApiError(403, "Unauthorised request");
    }
    await comment.deleteOne();
    return res.status(200).json(
        new ApiResponse(200, {}, "Comment deleted successfully")
    )
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }

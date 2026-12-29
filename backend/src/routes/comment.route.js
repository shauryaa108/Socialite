import {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    } from '../controllers/comment.controller.js';
import { Router } from "express";
import { verifyJWT, optionalJWT } from '../middleware/auth.middleware.js';

const router = Router()

router.route('/:videoId')
    .get(optionalJWT, getVideoComments)
    .post(verifyJWT, addComment);
router.route('/c/:commentId')
    .patch(verifyJWT , updateComment)
    .delete(verifyJWT, deleteComment);

export {router}

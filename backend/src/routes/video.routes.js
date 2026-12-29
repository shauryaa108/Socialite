import { Router } from "express";
import { publishAvideo , getAllVideos, getVideoById, addView, updateVideo, deleteVideo, toggleUploadStatus} from "../controllers/video.controller.js";
import { verifyJWT, optionalJWT } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/multer.middleware.js";
const router = Router();

router.route("/publish").post(verifyJWT,upload.fields([
        {
            name: "videoFile",
            maxCount: 1
        },
        {
            name: "thumbnail",
            maxCount: 1
        }
    ]), publishAvideo)
router.route('/').get(optionalJWT, getAllVideos)
router.route('/:videoId').get(optionalJWT, getVideoById)
router.route('/:videoId/view').post(addView)
router.route('/u/:videoId').patch(verifyJWT,upload.single("thumbnail"), updateVideo)
router.route('/d/:videoId').delete(verifyJWT, deleteVideo)
router.route('/u/t/:videoId').patch(verifyJWT, toggleUploadStatus)

export default router;

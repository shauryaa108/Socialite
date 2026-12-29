import multer from "multer";
import fs from "fs";
import path from "path";

const uploadDir = path.resolve("public/temp");

fs.mkdirSync(uploadDir, { recursive: true });

const FileUsingMulter = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

export const upload = multer({
    storage: FileUsingMulter,
    limits: { fileSize: 100 * 1024 * 1024, files: 2 },
    fileFilter: (req, file, cb) => {
        const type = file.fieldname === "videoFile" ? "video/" : "image/"
        if (file.mimetype.startsWith(type)) return cb(null, true)
        cb(Object.assign(new Error(`${file.fieldname} must be ${type === "video/" ? "a video" : "an image"}`), { status: 400 }))
    }
});

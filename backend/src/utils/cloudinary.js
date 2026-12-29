import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_SECRET_API_KEY,
    api_secret: process.env.CLOUDINARY_CLOUD_API_SECRET
});

const uploadOnCloudinary = async (localfilePath) => {
    if (!localfilePath) return null;

    try {
        const response = await cloudinary.uploader.upload(localfilePath, {
            resource_type: "auto"
        });

        return response;
    } catch (error) {
        console.error("Cloudinary upload failed:", error.message);
        return null;
    } finally {
        if (fs.existsSync(localfilePath)) {
            fs.unlinkSync(localfilePath);
        }
    }
};

export { uploadOnCloudinary };

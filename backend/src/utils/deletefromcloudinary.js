import {v2 as cloudinary} from "cloudinary";

const deletefromcloudinary = async (url) => {
    const m = url?.match(/\/(image|video)\/upload\/(?:v\d+\/)?(.+)\.[^./]+$/)
    if (!m) return
    try { await cloudinary.uploader.destroy(m[2], { resource_type: m[1] }) }
    catch (error) { console.error("Cloudinary delete failed:", error.message) }
}

export default deletefromcloudinary

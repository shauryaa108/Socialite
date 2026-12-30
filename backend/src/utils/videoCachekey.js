import crypto from "crypto"

const generateVideoKey = (params)=>{
    const hash = crypto.createHash("sha256").update(JSON.stringify(params)).digest("hex")
    return `videos:list:${hash}`;
}


export {generateVideoKey}
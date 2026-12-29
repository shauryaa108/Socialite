import { useEffect, useState } from 'react'

export default function FileInput({ onChange, ...props }) {
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!file) return setUrl('')
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  const Tag = file?.type.startsWith('video/') ? 'video' : 'img'
  return (
    <>
      <input type="file" {...props} onChange={(e) => { setFile(e.target.files[0] || null); onChange?.(e) }} />
      {url && <Tag className="preview" src={url} alt="Selected file preview" />}
    </>
  )
}

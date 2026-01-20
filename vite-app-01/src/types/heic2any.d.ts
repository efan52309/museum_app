declare module 'heic2any' {
  const heic2any: (options: {
    blob: Blob
    toType?: 'image/jpeg' | 'image/png'
    quality?: number
  }) => Promise<Blob | Blob[]>
  export default heic2any
}

import { generateReactNativeHelpers } from '@uploadthing/expo'
import { getInfoAsync } from 'expo-file-system/legacy'
import type { OurFileRouter } from '../../../api/src/uploadthing/upload-router'
import { getToken } from './auth'

const baseFetch = globalThis.fetch.bind(globalThis)

function getRequestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

function isLocalUri(url: string) {
  return (
    /^(file|content|ph|assets-library):\/\//.test(url) ||
    (url.startsWith('/') && !url.startsWith('//'))
  )
}

/**
 * @uploadthing/expo calls fetch(uri).blob() on picked files, which crashes RN
 * because Blob cannot be created from ArrayBuffer. RN FormData only needs uri.
 */
const reactNativeFetch: typeof fetch = async (input, init) => {
  const url = getRequestUrl(input)

  if (isLocalUri(url)) {
    return {
      ok: true,
      status: 200,
      blob: async () => new Blob(),
    } as Response
  }

  const headers = new Headers(init?.headers)
  const token = await getToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  return baseFetch(input, { ...init, headers })
}

export const { useImageUploader, useDocumentUploader, useUploadThing } =
  generateReactNativeHelpers<OurFileRouter>({
    url: `${process.env.EXPO_PUBLIC_SERVER_URL!}/api/uploadthing`,
    fetch: reactNativeFetch,
  })

type PickedAsset = {
  uri: string
  fileName?: string | null
  mimeType?: string | null
  type?: string | null
  fileSize?: number
}

async function resolveFileSize(asset: PickedAsset): Promise<number> {
  if (asset.fileSize && asset.fileSize > 0) return asset.fileSize

  const info = await getInfoAsync(asset.uri)
  if (info.exists && !info.isDirectory && info.size > 0) {
    return info.size
  }

  throw new Error('Could not determine image file size')
}

/** Build a File that RN FormData can upload via its uri field. */
export async function createReactNativeFile(asset: PickedAsset): Promise<File> {
  const name = asset.fileName ?? asset.uri.split('/').pop() ?? 'upload.jpg'
  const type = asset.mimeType ?? 'image/jpeg'
  const size = await resolveFileSize(asset)

  const file = Object.assign(new File([], name, { type }), { uri: asset.uri })
  Object.defineProperty(file, 'size', { value: size })

  return file
}

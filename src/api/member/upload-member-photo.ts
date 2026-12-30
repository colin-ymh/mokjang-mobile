import {Buffer} from 'buffer';
import {APP_CLIENT_URL} from '../../constants/env';

type SignedPhoto = {signedUrl: string; publicUrl: string};

export const photoDataPrefix = 'data:image/jpeg;base64,';
export const maxPhotoDataLength = 1_400_000;

export async function uploadMemberPhoto(churchId: number, image: string) {
  if (
    !APP_CLIENT_URL ||
    !image.startsWith(photoDataPrefix) ||
    image.length > maxPhotoDataLength
  ) {
    throw new Error('Member photo upload is unavailable.');
  }
  const response = await fetch(`${APP_CLIENT_URL}/api/storage/signed-upload`, {
    method: 'POST',
    credentials: 'include',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      bucket: 'profile',
      prefix: `church/${churchId}/member`,
      files: [{fileName: 'profile.jpg', fileType: 'image/jpeg'}],
    }),
  });
  if (!response.ok) throw new Error('Could not prepare the photo upload.');
  const {items}: {items?: SignedPhoto[]} = await response.json();
  const photo = items?.[0];
  if (
    !photo?.signedUrl ||
    !photo.publicUrl ||
    !photo.signedUrl.startsWith('https://') ||
    !photo.publicUrl.startsWith('https://')
  ) {
    throw new Error('The signed photo upload URL is unavailable.');
  }

  const body = Uint8Array.from(
    Buffer.from(image.slice(photoDataPrefix.length), 'base64'),
  );
  const upload = await fetch(photo.signedUrl, {
    method: 'PUT',
    credentials: 'omit',
    headers: {'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=3600'},
    body: body.buffer,
  });
  if (!upload.ok) throw new Error('Could not upload the photo.');
  return photo.publicUrl;
}

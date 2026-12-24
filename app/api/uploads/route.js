import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { requireUser, ok, fail, checkRate } from '@/lib/api';
import { isCloudinaryConfigured, uploadToCloudinary } from '@/lib/cloudinary';

const MAX_BYTES = 5 * 1024 * 1024;
const SIGNATURES = [
  { ext: 'jpg', label: 'JPEG', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', label: 'PNG', test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    ext: 'webp',
    label: 'WebP',
    test: (b) => b.length > 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

export async function POST(req) {
  const auth = await requireUser();
  if (auth.response) return auth.response;
  const limited = checkRate(req, 'upload', { limit: 40, windowMs: 60 * 60 * 1000, key: auth.user.id });
  if (limited) return limited;

  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
      return fail('Choose an image file to upload.', 400);
    }
    if (file.size > MAX_BYTES) return fail('Image is too large. The maximum size is 5 MB.', 413);
    if (file.size === 0) return fail('The image file is empty.', 400);

    const buffer = Buffer.from(await file.arrayBuffer());
    const signature = SIGNATURES.find((s) => s.test(buffer));
    if (!signature) return fail('Only JPEG, PNG or WebP images are allowed.', 415);
    // Declared MIME must agree with the magic bytes when the browser sends one.
    const declared = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[signature.ext];
    if (file.type && file.type !== declared && !(signature.ext === 'jpg' && file.type === 'image/jpg')) {
      return fail('The image type does not match the file contents.', 415);
    }

    if (isCloudinaryConfigured()) {
      const result = await uploadToCloudinary(buffer, 'foodbridge/donations');
      return ok({ url: result.secure_url, provider: 'cloudinary' });
    }

    if (process.env.VERCEL) {
      return fail('Image uploads need Cloudinary on serverless hosting. Add Cloudinary keys or paste an image URL instead.', 503);
    }

    const dir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(dir, { recursive: true });
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${signature.ext}`;
    await writeFile(path.join(dir, filename), buffer);
    return ok({ url: `/uploads/${filename}`, provider: 'local' });
  } catch (error) {
    console.error('[upload] Failed:', error.message);
    return fail('Upload failed. Please try again.', 500);
  }
}

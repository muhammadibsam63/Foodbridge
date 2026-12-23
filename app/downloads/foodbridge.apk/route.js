import { APK_BASE64 } from '@/lib/apkData';

export const runtime = 'nodejs';
export const dynamic = 'force-static';

const apkBuffer = Buffer.from(APK_BASE64, 'base64');

export async function GET() {
  return new Response(apkBuffer, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="foodbridge.apk"',
      'Content-Length': String(apkBuffer.length),
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

export async function HEAD() {
  return new Response(null, {
    headers: {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Disposition': 'attachment; filename="foodbridge.apk"',
      'Content-Length': String(apkBuffer.length),
      'Cache-Control': 'public, max-age=86400',
    },
  });
}

/** @type {import('next').NextConfig} */
const nextConfig={images:{remotePatterns:[{protocol:'https',hostname:'images.unsplash.com'},{protocol:'https',hostname:'res.cloudinary.com'}]},serverExternalPackages:['mongoose','bcrypt','mongodb-memory-server']};
export default nextConfig;

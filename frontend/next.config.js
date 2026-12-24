/**
 * Development rewrite: route /api/* to FastAPI backend on port 8000
 */
module.exports = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/api/:path*'
      }
    ]
  }
}

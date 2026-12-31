export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/download/Chalk-CG-FEL01C.html") {
      const asset = await env.ASSETS.fetch(new Request(new URL("/Chalk-CG-FEL01C", url), request));
      if (!asset.ok) return asset;
      const headers = new Headers(asset.headers);
      headers.set("Content-Disposition", 'attachment; filename="Chalk-CG-FEL01C.html"');
      return new Response(asset.body, { status: asset.status, headers });
    }
    return env.ASSETS.fetch(request);
  },
};

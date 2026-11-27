export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // API: List all links
    if (path === "/api/links" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM links ORDER BY code ASC").all();
      return Response.json(results);
    }

    // API: Create or update link
    if (path === "/api/links" && request.method === "POST") {
      const body = await request.json();
      const targetUrl = (body.url || "").trim();
      const title = (body.title || "ลิงก์ย่อ").trim();
      let code = (body.code || "").trim();

      if (!targetUrl) return Response.json({ error: "กรุณาใส่ URL" }, { status: 400 });
      if (!code) {
        const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        code = Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      }

      await env.DB.prepare(
        "INSERT OR REPLACE INTO links (code, title, url) VALUES (?, ?, ?)"
      ).bind(code, title, targetUrl).run();

      return Response.json({ code, title, url: targetUrl, shortUrl: `https://devkub.com/ly/${code}` });
    }

    // API: Delete link
    if (path.startsWith("/api/links/") && request.method === "DELETE") {
      const code = path.replace("/api/links/", "");
      await env.DB.prepare("DELETE FROM links WHERE code = ?").bind(code).run();
      return Response.json({ ok: true });
    }

    // Redirect: /ly/:code
    const match = path.match(/^\/ly\/([a-zA-Z0-9_-]+)\/?$/);
    if (match) {
      const code = match[1];
      const row = await env.DB.prepare("SELECT url FROM links WHERE code = ?").bind(code).first();
      if (row) {
        return Response.redirect(row.url, 302);
      }
      return new Response("ไม่พบลิงก์นี้ในระบบ", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    }

    // Admin UI: /ly or /ly/ or /
    if (path === "/ly" || path === "/ly/" || path === "/") {
      return new Response(HTML_UI, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Not Found", { status: 404 });
  },
};

const HTML_UI = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ระบบสร้าง Short Link + QR Code | รพ.ลาดยาว</title>
<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js"></script>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, sans-serif; background: #f4f6f9; margin: 0; padding: 20px; color: #222; }
  .container { max-width: 720px; margin: 0 auto; }
  h1 { text-align: center; color: #1a5276; font-size: 22px; margin-bottom: 6px; }
  .sub { text-align: center; color: #666; font-size: 13px; margin-bottom: 24px; }
  .box { background: #fff; border-radius: 12px; padding: 20px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); margin-bottom: 24px; }
  label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #333; }
  input { width: 100%; padding: 10px 12px; border: 1px solid #d0d7de; border-radius: 8px; font-size: 14px; margin-bottom: 14px; }
  .row { display: grid; grid-template-columns: 1fr 140px; gap: 12px; }
  button { background: #1a5276; color: #fff; border: none; padding: 12px 18px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; width: 100%; }
  button:hover { background: #154360; }
  .list { display: flex; flex-direction: column; gap: 16px; }
  .item { background: #fff; border-radius: 12px; padding: 16px; display: flex; align-items: center; justify-content: space-between; gap: 16px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }
  .info { flex: 1; min-width: 0; }
  .info h3 { margin: 0 0 4px; font-size: 15px; color: #1a5276; }
  .short { font-size: 13px; color: #0969da; font-weight: 600; text-decoration: none; display: inline-block; margin-bottom: 4px; }
  .target { font-size: 11px; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .qr-box { text-align: center; flex-shrink: 0; }
  .qr-svg svg { width: 1cm; height: 1cm; display: block; margin: 0 auto 6px; }
  .btn-sm { background: #eef2f6; color: #1a5276; padding: 4px 10px; font-size: 11px; border-radius: 6px; width: auto; }
  .btn-sm:hover { background: #dce4ec; }
</style>
</head>
<body>
<div class="container">
  <h1>🏥 ระบบสร้าง Short Link &amp; QR Code (1×1 ซม.)</h1>
  <p class="sub">โดเมน: <b>devkub.com/ly/xxx</b> | ฐานข้อมูล: Cloudflare D1</p>

  <div class="box">
    <form id="form">
      <label>ลิงก์ปลายทาง (URL รูปภาพหรือเอกสาร)</label>
      <input type="url" id="url" placeholder="https://drive.google.com/file/d/.../view" required>
      <div class="row">
        <div>
          <label>ชื่อฉลากยา / คำอธิบาย</label>
          <input type="text" id="title" placeholder="เช่น ยาหยอดตา">
        </div>
        <div>
          <label>รหัสสั้น (3 ตัว)</label>
          <input type="text" id="code" placeholder="เช่น 011 (เว้นว่าง=สุ่ม)" maxlength="10">
        </div>
      </div>
      <button type="submit">สร้าง Short Link + QR Code</button>
    </form>
  </div>

  <div class="list" id="list">กำลังโหลดข้อมูล...</div>
</div>

<script>
function makeQrSvg(text) {
  const qr = qrcode(0, 'L');
  qr.addData(text);
  qr.make();
  let svg = qr.createSvgTag({ cellSize: 2, margin: 2 });
  svg = svg.replace(/width="[^"]*"/, 'width="10mm"').replace(/height="[^"]*"/, 'height="10mm"');
  return svg;
}

function downloadSvg(code, name, svgStr) {
  const blob = new Blob([svgStr], { type: 'image/svg+xml' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'QR_' + (name || code) + '.svg';
  a.click();
}

async function loadLinks() {
  const res = await fetch('/api/links');
  const items = await res.json();
  const el = document.getElementById('list');
  el.innerHTML = items.map(item => {
    const shortUrl = 'https://devkub.com/ly/' + item.code;
    const svg = makeQrSvg(shortUrl);
    return \`
      <div class="item">
        <div class="info">
          <h3>\${item.title}</h3>
          <a class="short" href="/ly/\${item.code}" target="_blank">\${shortUrl}</a>
          <div class="target">\${item.url}</div>
        </div>
        <div class="qr-box">
          <div class="qr-svg">\${svg}</div>
          <button class="btn-sm" onclick='downloadSvg("\${item.code}", "\${item.title}", \${JSON.stringify(svg)})'>ดาวน์โหลด SVG</button>
        </div>
      </div>\`;
  }).join('');
}

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = document.getElementById('url').value;
  const title = document.getElementById('title').value;
  const code = document.getElementById('code').value;
  await fetch('/api/links', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url, title, code })
  });
  document.getElementById('form').reset();
  loadLinks();
});

loadLinks();
</script>
</body>
</html>`;

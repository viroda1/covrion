const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

// The script we will inject into every website to fix link clicks
const interceptorScript = `
<script>
    document.addEventListener('click', function(e) {
        let target = e.target.closest('a');
        if (target && target.href) {
            e.preventDefault(); // Stop the default navigation
            // Tell our parent window (Covrion UI) to load this new URL through the proxy
            window.parent.postMessage({ type: 'COVRION_NAVIGATE', url: target.href }, '*');
        }
    });
</script>
`;

app.get('/proxy', async (req, res) => {
    const targetUrl = req.query.url;
    if (!targetUrl) return res.status(400).send('URL is required');

    try {
        const response = await fetch(targetUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) CovrionBrowser/1.0' }
        });

        const contentType = response.headers.get('content-type') || '';

        // STRIP security headers for ALL responses
        const headers = new Headers(response.headers);
        headers.delete('X-Frame-Options');
        headers.delete('Content-Security-Policy');
        headers.forEach((value, key) => res.setHeader(key, value));

        // If it's HTML, inject our base tag and interceptor script
        if (contentType.includes('text/html')) {
            let body = await response.text();
            const baseTag = `<base href="${targetUrl}">`;
            // Inject right after <head>
            body = body.replace('<head>', `<head>${baseTag}${interceptorScript}`);
            res.send(body);
        } else {
            // For images, CSS, JS, etc., just pipe the raw data directly
            const buffer = await response.arrayBuffer();
            res.send(Buffer.from(buffer));
        }

    } catch (error) {
        res.status(500).send(`Covrion Proxy Error: ${error.message}`);
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Covrion running on http://localhost:${PORT}`);
});
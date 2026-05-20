const urlBar = document.getElementById('url-bar');
const goBtn = document.getElementById('go-btn');
const browserFrame = document.getElementById('browser-frame');

// Smart Search vs URL detection
function processInput(input) {
    input = input.trim();
    if (!input) return null;

    // If it has spaces, or doesn't have a dot, assume it's a search query
    if (input.includes(' ') || !input.includes('.')) {
        return `https://duckduckgo.com/?q=${encodeURIComponent(input)}`;
    }

    // Otherwise, treat it as a URL
    if (!input.startsWith('http://') && !input.startsWith('https://')) {
        input = 'https://' + input;
    }
    
    return input;
}

function loadUrl() {
    const targetUrl = processInput(urlBar.value);
    if (!targetUrl) return;

    // Update the URL bar to show the final URL (useful if it was a search)
    urlBar.value = targetUrl;

    // Route through proxy
    const proxyUrl = `/proxy?url=${encodeURIComponent(targetUrl)}`;
    browserFrame.src = proxyUrl;
}

// Listen for messages from the interceptor script inside the iframe
window.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'COVRION_NAVIGATE') {
        const newUrl = event.data.url;
        urlBar.value = newUrl; // Update the address bar
        browserFrame.src = `/proxy?url=${encodeURIComponent(newUrl)}`; // Load via proxy
    }
});

goBtn.addEventListener('click', loadUrl);
urlBar.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') loadUrl();
});
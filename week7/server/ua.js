const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python-requests|headless|monitor|uptime/i;

// Reads a browser's User-Agent text into simple labels for the analytics charts
export function parseUserAgent(ua = '') {
  const browser =
    /Edg(e|A|iOS)?\//.test(ua) ? 'Edge' :
    /OPR\/|Opera/.test(ua) ? 'Opera' :
    /SamsungBrowser/.test(ua) ? 'Samsung Internet' :
    /Firefox\/|FxiOS/.test(ua) ? 'Firefox' :
    /Chrome\/|CriOS/.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' : 'Other';

  const os =
    /Windows/.test(ua) ? 'Windows' :
    /Android/.test(ua) ? 'Android' :
    /iPhone|iPad|iPod/.test(ua) ? 'iOS' :
    /Mac OS X|Macintosh/.test(ua) ? 'macOS' :
    /CrOS/.test(ua) ? 'ChromeOS' :
    /Linux/.test(ua) ? 'Linux' : 'Other';

  const device =
    /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'Tablet' :
    /Mobi|iPhone|Android/.test(ua) ? 'Mobile' : 'Desktop';

  return { browser, os, device, isBot: !ua || BOT.test(ua) };
}

// "https://news.example.com/a/b?x=1" -> "news.example.com"; no referrer -> null (shown as Direct)
export function referrerHost(referer) {
  if (!referer) return null;
  try { return new URL(referer).hostname.replace(/^www\./, '') || null; } catch { return null; }
}

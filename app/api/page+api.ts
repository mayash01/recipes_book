// Fetches a recipe page for the app. Browsers aren't allowed to read other sites
// directly, so the app asks its own server (EAS Hosting) to do it. No CORS headers
// are sent, so only this app's own pages can use it from a browser.

const MAX_LENGTH = 3_000_000;

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export async function GET(request: Request) {
  let url: URL;
  try {
    url = new URL(new URL(request.url).searchParams.get('url') ?? '');
  } catch {
    return text('Not a valid link.', 400);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return text('Not a web link.', 400);
  }

  try {
    const response = await fetch(url, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'he,en;q=0.8',
      },
    });
    if (!response.ok) return text(`The site answered with error ${response.status}.`, 502);
    if (!(response.headers.get('content-type') ?? '').includes('html')) {
      return text('This link is not a web page.', 415);
    }
    const html = await response.text();
    return new Response(html.slice(0, MAX_LENGTH), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  } catch {
    return text('The page could not be opened.', 502);
  }
}

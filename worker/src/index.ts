import {
  extractChart,
  unbracketHeadings,
} from "../../utils/functions/extract-chart";
import { joinChartSyllables } from "../../utils/functions/join-syllables";
import { worshipTogetherChart } from "../../utils/functions/worship-together-chart";

interface Env {
  ASSETS: Fetcher;
  BROWSER: {
    quickAction(action: "scrape", options: object): Promise<Response>;
  };
}

type Song = { title: string; artist: string; chart: string };

const userAgent =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36";

const entities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#039": "'",
  "#39": "'",
  nbsp: " ",
};
const decode = (text: string) =>
  text.replace(/&(amp|lt|gt|quot|#0?39|nbsp);/g, (_, e) => entities[e]);

/** Ultimate Guitar puts each page's data as JSON in a js-store element. */
async function fetchedStore(url: string) {
  const response = await fetch(url, { headers: { "User-Agent": userAgent } });
  const html = await response.text();
  const store = html.match(/class="js-store" data-content="([^"]*)"/)?.[1];

  return { status: response.status, store: store && decode(store) };
}

/** Ultimate Guitar blocks plain fetches from Workers, so load it in a browser. */
async function renderedStore(env: Env, url: string, browser?: "kitesurf") {
  const response = await env.BROWSER.quickAction("scrape", {
    url,
    elements: [{ selector: ".js-store" }],
    // The page's own scripts remove js-store once they've read it.
    rejectResourceTypes: ["script"],
    ...(browser && { browser }),
  });
  const json: any = await response.json();
  const [element] = (json.result ?? json.results ?? json)[0]?.results ?? [];

  return element?.attributes?.find((a: any) => a.name === "data-content")
    ?.value as string | undefined;
}

async function ultimateGuitarData(env: Env, url: string) {
  const fetched = await fetchedStore(url);
  let store = fetched.store;

  for (const browser of [undefined, "kitesurf"] as const) {
    if (store) break;
    store = await renderedStore(env, url, browser).catch(() => undefined);
  }

  if (!store) {
    throw new Error(
      `Ultimate Guitar did not return the page (HTTP ${fetched.status})`,
    );
  }

  return JSON.parse(store).store.page.data;
}

/**
 * Ultimate Guitar's Android app API answers in JSON without the bot check the
 * website has. It's unofficial: the key is the app's MD5 of a random device id,
 * the UTC date and hour, and "createLog()".
 */
async function mobileApi(path: string) {
  const device = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const now = new Date();
  const hour = `${now.toISOString().slice(0, 10)}:${now.getUTCHours()}`;
  const digest = await crypto.subtle.digest(
    "MD5",
    new TextEncoder().encode(`${device}${hour}createLog()`),
  );
  const key = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const response = await fetch(`https://api.ultimate-guitar.com/api/v1/${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "UGT_ANDROID/7.4.4 (Pixel 7; Android 14)",
      "X-UG-CLIENT-ID": device,
      "X-UG-API-KEY": key,
    },
  });
  // The app API answers a search with no matches with 404.
  if (response.status === 404) return {};
  if (!response.ok) throw new Error(`UG app API HTTP ${response.status}`);

  return response.json<any>();
}

const slug = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type Result = {
  title: string;
  artist: string;
  rating: number;
  votes: number;
  url: string;
};

const result = (r: any, url: string): Result => ({
  title: r.song_name,
  artist: r.artist_name,
  rating: Math.round((r.rating ?? 0) * 10) / 10,
  votes: r.votes ?? 0,
  url,
});

async function mobileSearch(query: string) {
  const data = await mobileApi(
    `tab/search?title=${encodeURIComponent(query)}&page=1&type[]=300`,
  );

  return (data.tabs ?? [])
    .filter((r: any) => r.type === "Chords" && r.tab_access_type === "public")
    .map((r: any) =>
      result(
        r,
        `https://tabs.ultimate-guitar.com/tab/${slug(r.artist_name)}/${slug(r.song_name)}-chords-${r.id}`,
      ),
    );
}

async function search(env: Env, query: string): Promise<Result[]> {
  const fast = await mobileSearch(query).catch(() => null);
  if (fast) return fast;

  const data = await ultimateGuitarData(
    env,
    `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(query)}`,
  );

  return (data.results ?? [])
    .filter((r: any) => r.type === "Chords" && r.tab_url?.includes("/tab/"))
    .map((r: any) => result(r, r.tab_url));
}

async function ultimateGuitarTab(env: Env, url: string) {
  const id = url.match(/-(\d+)\/?$/)?.[1];
  const fast =
    id &&
    (await mobileApi(`tab/info?tab_id=${id}&tab_access_type=public`).catch(
      () => null,
    ));
  if (fast?.content) return fast;

  const data = await ultimateGuitarData(env, url);

  return { ...data.tab, content: data.tab_view.wiki_tab.content };
}

async function importUltimateGuitar(env: Env, url: string): Promise<Song> {
  const tab = await ultimateGuitarTab(env, url);
  const content = (tab.content as string)
    .replace(/\[\/?(ch|tab)\]/g, "")
    .replace(/\r/g, "");

  return {
    title: tab.song_name,
    artist: tab.artist_name,
    chart: extractChart(content) ?? content,
  };
}

async function pageText(env: Env, url: string, browser?: "kitesurf") {
  const response = await env.BROWSER.quickAction("scrape", {
    url,
    elements: [{ selector: "title" }, { selector: "body" }],
    gotoOptions: { waitUntil: "networkidle2" },
    ...(browser && { browser }),
  });
  const json: any = await response.json();
  const [title, body] = (json.result ?? json.results ?? json).map(
    (r: any) => r.results?.[0]?.text ?? "",
  );
  return { title: title as string, body: body as string };
}

/** Worship Together is behind a bot wall, so read its chord markup in a browser. */
async function importWorshipTogether(env: Env, url: string): Promise<Song> {
  const response = await env.BROWSER.quickAction("scrape", {
    url,
    elements: [
      { selector: "title" },
      { selector: "h1" },
      { selector: ".chord-pro-disp .chord-pro-line" },
    ],
    gotoOptions: { waitUntil: "networkidle2" },
  });
  const json: any = await response.json();
  const [pageTitle, heading, lines] = (json.result ?? json.results ?? json).map(
    (r: any) => r.results ?? [],
  );
  const chart = worshipTogetherChart(lines.map((l: any) => l.html as string));
  if (!chart) throw new Error("Couldn't find chords on that page");

  // Page titles read "Goodness Of God - Bethel | Worship Together".
  const artist =
    (pageTitle[0]?.text as string | undefined)
      ?.replace(/\s*\|\s*Worship Together\s*$/, "")
      .split(/\s+[-–]\s+/)
      .at(-1) ?? "";

  return { title: heading[0]?.text?.trim() ?? "", artist, chart };
}

/** Any other site: load it in a browser and find the chord chart in its text. */
async function importPage(env: Env, url: string): Promise<Song> {
  for (const browser of [undefined, "kitesurf"] as const) {
    const page = await pageText(env, url, browser).catch(() => null);
    const chart = page && extractChart(page.body);
    if (chart) {
      const [title = "", artist = ""] = page.title
        .replace(/\([^)]*\)/g, "")
        .split(/\s+(?:chords|by|-|–|\|)(?:\s+|$)/i)
        .map((part) => part.replace(/^[-–|\s]+|[-–|\s]+$/g, ""))
        .filter(Boolean);
      return { title, artist, chart };
    }
  }
  throw new Error("Couldn't find chords on that page");
}

async function api(env: Env, pathname: string, searchParams: URLSearchParams) {
  if (pathname === "/api/search") {
    return search(env, searchParams.get("q") ?? "");
  }

  const url = new URL(searchParams.get("url") ?? "");
  const song =
    /(^|\.)ultimate-guitar\.com$/.test(url.hostname) &&
    url.pathname.startsWith("/tab/")
      ? await importUltimateGuitar(env, url.href)
      : /(^|\.)worshiptogether\.com$/.test(url.hostname)
        ? await importWorshipTogether(env, url.href)
        : await importPage(env, url.href);

  return {
    ...song,
    chart: unbracketHeadings(joinChartSyllables(song.chart)),
  };
}

/** Ultimate Guitar can take seconds to reach, so keep answers for a day. */
const cacheSeconds = 60 * 60 * 24;
/** Bump when chart cleanup changes, so cached imports aren't served stale. */
const cacheVersion = "2";

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname !== "/api/search" && pathname !== "/api/import") {
      return env.ASSETS.fetch(request);
    }

    const key = new URL(request.url);
    const q = searchParams.get("q");
    if (q) key.searchParams.set("q", q.trim().toLowerCase());
    key.searchParams.set("v", cacheVersion);
    const cached = await caches.default.match(key.href);
    if (cached) return cached;

    try {
      const response = Response.json(await api(env, pathname, searchParams), {
        headers: { "Cache-Control": `s-maxage=${cacheSeconds}` },
      });
      ctx.waitUntil(caches.default.put(key.href, response.clone()));

      return response;
    } catch (error) {
      return Response.json(
        { error: (error as Error).message },
        { status: 502 },
      );
    }
  },
} satisfies ExportedHandler<Env>;

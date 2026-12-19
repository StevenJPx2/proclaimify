import {
  extractChart,
  unbracketHeadings,
} from "../../utils/functions/extract-chart";
import { joinChartSyllables } from "../../utils/functions/join-syllables";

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

async function search(env: Env, query: string) {
  const data = await ultimateGuitarData(
    env,
    `https://www.ultimate-guitar.com/search.php?search_type=title&value=${encodeURIComponent(query)}`,
  );
  return (data.results ?? [])
    .filter((r: any) => r.type === "Chords" && r.tab_url?.includes("/tab/"))
    .map((r: any) => ({
      title: r.song_name,
      artist: r.artist_name,
      rating: Math.round((r.rating ?? 0) * 10) / 10,
      votes: r.votes ?? 0,
      url: r.tab_url,
    }));
}

async function importUltimateGuitar(env: Env, url: string): Promise<Song> {
  const data = await ultimateGuitarData(env, url);
  const content = (data.tab_view.wiki_tab.content as string)
    .replace(/\[\/?(ch|tab)\]/g, "")
    .replace(/\r/g, "");
  return {
    title: data.tab.song_name,
    artist: data.tab.artist_name,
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

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url);
    try {
      if (pathname === "/api/search") {
        return Response.json(await search(env, searchParams.get("q") ?? ""));
      }
      if (pathname === "/api/import") {
        const url = new URL(searchParams.get("url") ?? "");
        const song =
          /(^|\.)ultimate-guitar\.com$/.test(url.hostname) &&
          url.pathname.startsWith("/tab/")
            ? await importUltimateGuitar(env, url.href)
            : await importPage(env, url.href);
        return Response.json({
          ...song,
          chart: unbracketHeadings(joinChartSyllables(song.chart)),
        });
      }
    } catch (error) {
      return Response.json(
        { error: (error as Error).message },
        { status: 502 },
      );
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

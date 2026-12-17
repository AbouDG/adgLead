import { ApifyClient } from "apify-client";
import type { ApifyGooglePlaceItem } from "./normalize";

function getApifyClient(): ApifyClient {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error("Missing APIFY_TOKEN environment variable.");
  }
  return new ApifyClient({ token });
}

export interface StartGooglePlacesRunParams {
  query: string;
  city: string;
  countryName: string;
  maxResults: number;
  language: "fr" | "en" | "pt";
  webhookUrl?: string;
}

export async function startGooglePlacesRun(params: StartGooglePlacesRunParams) {
  const client = getApifyClient();
  const actorId = process.env.APIFY_ACTOR_ID || "compass/crawler-google-places";

  const input = {
    searchStringsArray: [params.query],
    locationQuery: `${params.city}, ${params.countryName}`,
    maxCrawledPlacesPerSearch: params.maxResults,
    language: params.language,
    scrapeContacts: true,
    skipClosedPlaces: true,
  };

  const webhooks = params.webhookUrl
    ? [
        {
          eventTypes: [
            "ACTOR.RUN.SUCCEEDED" as const,
            "ACTOR.RUN.FAILED" as const,
            "ACTOR.RUN.ABORTED" as const,
            "ACTOR.RUN.TIMED_OUT" as const,
          ],
          requestUrl: params.webhookUrl,
          payloadTemplate:
            '{"runId":{{resource.id}},"eventType":{{eventType}}}',
        },
      ]
    : undefined;

  const run = await client.actor(actorId).start(input, { webhooks });
  return {
    runId: run.id,
    datasetId: run.defaultDatasetId,
    status: run.status,
  };
}

export async function getApifyRun(runId: string) {
  const client = getApifyClient();
  return client.run(runId).get();
}

export async function getApifyDatasetItems(
  datasetId: string
): Promise<ApifyGooglePlaceItem[]> {
  const client = getApifyClient();
  const { items } = await client.dataset(datasetId).listItems({ clean: true });
  return items as ApifyGooglePlaceItem[];
}

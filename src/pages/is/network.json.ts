import { siteGraph } from '~/lib/sitegraph';

/** The data behind /is/network/, fetched only by that page. */
export const GET = async () => Response.json(await siteGraph('is'));

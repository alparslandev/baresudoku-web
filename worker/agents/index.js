import { discoveryResponse, serverInfo } from './discovery.js';
import { mcpResponse } from './mcp.js';
import { pageResponse } from './pages.js';
import { searchResponse } from './search.js';

export async function agentResponse(request, assets, site, tools) {
  const { pathname } = new URL(request.url);
  if (pathname === '/mcp') {
    return mcpResponse(request, { info: serverInfo(site), instructions: site.serverInstructions, tools: tools.definitions, callTool: (name, input) => tools.call(name, input, assets, site) });
  }
  if (request.method === 'GET' || request.method === 'HEAD') {
    if (pathname === '/.well-known/search') return searchResponse(request, assets, site);
    const document = await discoveryResponse(pathname, site);
    if (document) return request.method === 'HEAD' ? new Response(null, document) : document;
  }
  return pageResponse(request, assets, site);
}

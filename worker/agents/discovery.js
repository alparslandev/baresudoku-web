const CARD_TYPE = 'application/mcp-server-card+json';
const CATALOG_TYPE = 'application/ai-catalog+json';
const LINKSET_TYPE = 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';
const MARKDOWN = 'text/markdown; charset=utf-8';

const hostOf = site => new URL(site.url).hostname;
const skillPath = site => `/.well-known/agent-skills/${site.skill.name}/SKILL.md`;

export function serverInfo(site) {
  return { name: `${hostOf(site).split('.').reverse().join('.')}/${site.topic}`, title: site.name, version: site.serverVersion, websiteUrl: site.url };
}

export function serverCard(site) {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    ...serverInfo(site),
    description: site.serverDescription,
    remotes: [{ type: 'streamable-http', url: `${site.url}/mcp` }]
  };
}

export function aiCatalog(site) {
  return {
    specVersion: '0.9',
    host: { displayName: site.name, documentationUrl: `${site.url}/llms.txt` },
    entries: [
      {
        identifier: `urn:air:${hostOf(site)}:${site.topic}:mcp`,
        displayName: `${site.name} MCP`,
        description: site.serverDescription,
        type: CARD_TYPE,
        url: `${site.url}/mcp/server-card`,
        representativeQueries: site.exampleQueries
      }
    ]
  };
}

export function apiCatalog(site) {
  const guide = [{ href: site.url + skillPath(site), type: 'text/markdown' }];
  return {
    linkset: [
      { anchor: `${site.url}/mcp`, 'service-desc': [{ href: `${site.url}/mcp/server-card`, type: CARD_TYPE }], 'service-doc': guide },
      { anchor: `${site.url}/.well-known/search`, 'service-doc': guide },
      ...site.dataFiles.map(({ path, page }) => ({ anchor: site.url + path, 'service-doc': [{ href: site.url + page, type: 'text/html' }] }))
    ]
  };
}

export function skillMarkdown(site) {
  return `---\nname: ${site.skill.name}\ndescription: ${JSON.stringify(site.skill.description)}\n---\n\n${site.skill.body.join('\n')}\n`;
}

async function digestOf(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return `sha256:${[...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

export async function skillsIndex(site) {
  const { name, description } = site.skill;
  return {
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [{ name, type: 'skill-md', description, url: skillPath(site), digest: await digestOf(skillMarkdown(site)) }]
  };
}

export async function discoveryResponse(path, site) {
  const json = (body, type) => [JSON.stringify(body), type];
  const documents = {
    '/.well-known/api-catalog': () => json(apiCatalog(site), LINKSET_TYPE),
    '/.well-known/ai-catalog.json': () => json(aiCatalog(site), CATALOG_TYPE),
    '/.well-known/agent-skills/index.json': async () => json(await skillsIndex(site), 'application/json'),
    [skillPath(site)]: () => [skillMarkdown(site), MARKDOWN],
    '/mcp/server-card': () => json(serverCard(site), CARD_TYPE)
  };
  if (!Object.hasOwn(documents, path)) return null;
  const [body, type] = await documents[path]();
  return new Response(body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' } });
}

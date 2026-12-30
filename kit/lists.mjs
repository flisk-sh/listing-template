// The Flisk lists. The menu, the box "More lists" and the README of every list read them from here.
import { KIND } from '../kind.mjs';

export const LISTS = [
  { id: 'skills', name: 'Skills', title: 'Awesome Claude Skills', site: 'https://skills.flisk.si', repo: 'https://github.com/flisk-sh/awesome-claude-skills', what: 'Teach Claude a job' },
  { id: 'apps', name: 'Apps', title: 'Awesome Claude Apps', site: 'https://apps.flisk.si', repo: 'https://github.com/flisk-sh/awesome-claude-apps', what: 'Apps you open and use' },
  { id: 'agents', name: 'Agents', title: 'Awesome Claude Agents', site: 'https://agents.flisk.si', repo: 'https://github.com/flisk-sh/awesome-claude-agents', what: 'Workers that finish a job' },
  { id: 'servers', name: 'MCP servers', title: 'Awesome MCP Servers', site: 'https://mcps.flisk.si', repo: 'https://github.com/flisk-sh/awesome-mcp-servers', what: 'Tools that Claude can use' },
  { id: 'tools', name: 'Developer tools', title: 'DevEx Roadmap', site: 'https://roadmap.flisk.si', repo: 'https://github.com/flisk-sh/roadmap', what: 'Compare developer tools' },
  { id: 'websites', name: 'Websites', title: 'Awesome AI Built Websites', site: 'https://websites.flisk.si', repo: 'https://github.com/flisk-sh/awesome-ai-built-websites', what: 'Live sites made with AI models, side by side' },
];
export const otherLists = LISTS.filter((l) => l.id !== KIND.id);

/** robots.txt matching as Google documents it: most specific group, longest rule wins, allow wins ties. */
export interface Robots {
  groups: Array<{ agents: string[]; rules: Array<{ allow: boolean; path: string }> }>;
  sitemaps: string[];
  ignored: string[];
}

export function parseRobots(text: string): Robots {
  const robots: Robots = { groups: [], sitemaps: [], ignored: [] };
  let group: Robots['groups'][number] | undefined;
  let lastWasAgent = false;
  for (const raw of text.slice(0, 500 * 1024).split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const match = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!match) continue;
    const key = match[1]!.toLowerCase();
    const value = match[2]!.trim();
    if (key === 'user-agent') {
      if (!lastWasAgent || !group) robots.groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    if (key === 'sitemap') {
      robots.sitemaps.push(value);
      continue;
    }
    if (key === 'allow' || key === 'disallow') {
      if (group && value) group.rules.push({ allow: key === 'allow', path: value });
    } else {
      robots.ignored.push(line);
    }
    lastWasAgent = false;
  }
  return robots;
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const parts = body.split('*');
  let position = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    if (i === 0) {
      if (!path.startsWith(part)) return false;
      position = part.length;
    } else if (anchored && i === parts.length - 1) {
      return path.endsWith(part) && path.length - part.length >= position;
    } else {
      const found = path.indexOf(part, position);
      if (found === -1) return false;
      position = found + part.length;
    }
  }
  return !anchored || position === path.length;
}

const encode = (path: string): string => {
  try {
    return encodeURI(decodeURI(path));
  } catch {
    return path;
  }
};

/** Returns the blocking rule, or undefined when the URL may be crawled. */
export function blockedBy(robots: Robots, url: string, agent = 'googlebot'): string | undefined {
  const named = robots.groups.filter((g) => g.agents.includes(agent));
  const groups = named.length ? named : robots.groups.filter((g) => g.agents.includes('*'));
  const { pathname, search } = new URL(url);
  const path = encode(pathname + search);
  let best: { allow: boolean; path: string } | undefined;
  for (const rule of groups.flatMap((g) => g.rules)) {
    if (!matches(encode(rule.path), path)) continue;
    if (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow)) {
      best = rule;
    }
  }
  return best && !best.allow ? `Disallow: ${best.path}` : undefined;
}

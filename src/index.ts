import { checkCrawl } from './crawl.ts';
import { render } from './findings.ts';
import { searchGuidance } from './knowledge.ts';
import { checkLanguages } from './languages.ts';
import { auditPage } from './page.ts';
import { checkSchema, serve } from './server.ts';
import { auditSite } from './site.ts';
import { analyzeSearchData } from './searchdata.ts';
import { checkSpam } from './spam.ts';
import { checkSpeed } from './speed.ts';
import { checkUpdates } from './updates.ts';

const HELP = `groundseo — SEO checks grounded in Google's documentation (unofficial)

  groundseo                      start the MCP server (stdio)
  groundseo page <url>           audit one page
  groundseo site <url> [limit]   audit a sample of a site
  groundseo spam <url> [limit]   spam policy signals
  groundseo crawl <url>          robots.txt, sitemap, redirects
  groundseo speed <url> [desktop]  Core Web Vitals
  groundseo languages <url>      language versions
  groundseo gsc <csv> [earlier]  Search Console export
  groundseo schema <url>         structured data
  groundseo search <words>       search the guidance notes
  groundseo updates              recent ranking updates`;

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  const target = () => {
    if (!rest[0]) throw new Error(`"${command}" needs a URL.\n\n${HELP}`);
    return rest[0];
  };
  switch (command) {
    case undefined:
    case 'mcp':
      return serve();
    case 'page':
      return console.log(render(await auditPage(target())));
    case 'site':
      return console.log(render(await auditSite(target(), Number(rest[1]) || undefined)));
    case 'spam':
      return console.log(await checkSpam(target(), Number(rest[1]) || undefined));
    case 'crawl':
      return console.log(render(await checkCrawl(target())));
    case 'speed':
      return console.log(await checkSpeed(target(), rest[1] === 'desktop' ? 'desktop' : 'mobile'));
    case 'languages':
      return console.log(await checkLanguages(target()));
    case 'gsc':
      if (!rest[0]) throw new Error(HELP);
      return console.log(analyzeSearchData(rest[0], rest[1]));
    case 'schema':
      return console.log(await checkSchema({ url: target() }));
    case 'search':
      return console.log(searchGuidance(rest.join(' ')));
    case 'updates':
      return console.log(await checkUpdates());
    default:
      console.log(HELP);
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});

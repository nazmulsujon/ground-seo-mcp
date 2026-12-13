import { fetchUrl } from './net.ts';

const FEED = 'https://status.search.google.com/incidents.json';

interface Incident {
  begin?: string;
  end?: string;
  external_desc?: string;
  service_name?: string;
  uri?: string;
  most_recent_update?: { text?: string };
}

export function formatUpdates(incidents: Incident[], limit: number): string {
  const ranking = incidents
    .filter((i) => i.service_name === 'Ranking')
    .sort((a, b) => String(b.begin).localeCompare(String(a.begin)))
    .slice(0, limit);
  const lines = ['# Ranking updates from the Google Search Status Dashboard', ''];
  for (const i of ranking) {
    // The feed dates an announced update before its rollout starts.
    const announced = !i.end && /pre-?announc|scheduled to be released/i.test(i.most_recent_update?.text ?? '');
    const state = announced
      ? `announced ${i.begin?.slice(0, 10) ?? '?'}; the dashboard has not yet reported the rollout`
      : `began ${i.begin?.slice(0, 10) ?? '?'}, ${i.end ? `completed ${i.end.slice(0, 10)}` : 'NOT marked complete'}`;
    lines.push(
      `- ${i.external_desc ?? 'Update'}: ${state} (https://status.search.google.com/${i.uri ?? ''})`,
    );
  }
  if (!ranking.length) lines.push('The feed lists no ranking updates.');
  lines.push('', 'Before judging a traffic change, wait until the rollout is complete plus one week.', `Feed: ${FEED}`);
  return lines.join('\n');
}

export async function checkUpdates(limit = 10): Promise<string> {
  const response = await fetchUrl(FEED);
  if (response.status !== 200) throw new Error(`Status dashboard answered ${response.status}`);
  return formatUpdates(JSON.parse(response.body) as Incident[], Math.min(Math.max(1, limit), 50));
}

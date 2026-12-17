import fs from 'node:fs';
import path from 'node:path';

const config = JSON.parse(fs.readFileSync('profile/config.json', 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN found. Skipping fetch; render.mjs will use sample data.');
  process.exit(0);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: UPDATED_AT, direction: DESC}) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 5, orderBy: {field: SIZE, direction: DESC}) {
            edges {
              size
              node { name color }
            }
          }
        }
      }
      pullRequests { totalCount }
      issues { totalCount }
      contributionsCollection {
        totalCommitContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Authorization: `bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ query, variables: { login: config.username } })
});

const json = await res.json();
if (json.errors) {
  console.error('GraphQL errors:', json.errors);
  process.exit(1);
}

const u = json.data.user;
const stars = u.repositories.nodes.reduce((sum, r) => sum + r.stargazerCount, 0);

const langMap = {};
for (const repo of u.repositories.nodes) {
  for (const edge of repo.languages.edges) {
    const name = edge.node.name;
    langMap[name] = (langMap[name] || 0) + edge.size;
  }
}

const totalBytes = Object.values(langMap).reduce((a, b) => a + b, 0) || 1;
const languages = Object.entries(langMap)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 6)
  .map(([name, size]) => ({ name, pct: Math.max(1, Math.round((size / totalBytes) * 100)) }));

const out = {
  sample: false,
  stats: {
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount
  },
  languages,
  calendar: u.contributionsCollection.contributionCalendar
};

fs.mkdirSync(path.join('profile', 'data'), { recursive: true });
fs.writeFileSync('profile/data/github.json', JSON.stringify(out, null, 2));
console.log('Saved profile/data/github.json');

import path from 'node:path';

// docs/ is written to read well on GitHub: every page opens with a `# Title` and links to other pages as relative
// `.md` files. On the site Starlight prints the title itself and pages live at `/<slug>/`, so this drops the leading
// H1 and rewrites links: `.md` pages to site URLs, anything else in the repo to GitHub.

interface Node {
  type: string;
  depth?: number;
  url?: string;
  children?: Node[];
}

const REPO = 'https://github.com/OpenV-FiveM/openv/blob/main/';

function slugOf(rel: string): string {
  const noExt = rel.replace(/\.mdx?$/, '').replace(/\\/g, '/');
  const slug = noExt === 'index' ? '' : noExt.replace(/\/index$/, '');
  return slug
    .split('/')
    .map((part) => part.toLowerCase())
    .join('/');
}

export function remarkDocs(options: { docsDir: string; base: string }) {
  const base = options.base.replace(/\/$/, '');
  const repoRoot = path.resolve(options.docsDir, '..');
  const page = (slug: string, hash: string) => `${base}/${slug}${slug ? '/' : ''}${hash}`;

  const rewrite = (url: string, file: string): string => {
    if (/^[a-z]+:/i.test(url) || url.startsWith('#') || url.startsWith('//')) return url;
    const [target = '', hash = ''] = url.split(/(?=#)/);
    if (target.startsWith('/')) return page(target.replace(/^\/|\/$/g, ''), hash);
    const resolved = path.resolve(path.dirname(file), target);
    const inDocs = path.relative(options.docsDir, resolved);
    if (!inDocs.startsWith('..') && /\.mdx?$/.test(inDocs)) return page(slugOf(inDocs), hash);
    return REPO + path.relative(repoRoot, resolved).replace(/\\/g, '/') + hash;
  };

  return (tree: Node, file: { path?: string; history?: string[] }) => {
    const source = file.path ?? file.history?.[0];
    const first = tree.children?.findIndex((n) => n.type !== 'yaml' && n.type !== 'html') ?? -1;
    if (first >= 0 && tree.children![first]!.type === 'heading' && tree.children![first]!.depth === 1) {
      tree.children!.splice(first, 1);
    }
    if (!source) return;
    const visit = (node: Node) => {
      if ((node.type === 'link' || node.type === 'definition') && node.url)
        node.url = rewrite(node.url, source);
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}

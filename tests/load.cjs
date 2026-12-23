// Minimal fixture for the marked project content. The browser suite also
// exercises the full DOM, links, skills and on-device models.
const fs = require('node:fs');
const html = fs.readFileSync(require.resolve('../index.html'),'utf8');
module.exports = (page = html) => {
  global.window = {};
  const attrs = tag => Object.fromEntries(Array.from(tag.matchAll(/ data-([\w-]+)="([^"]+)"/g),
    ([,k,v]) => [k,v]));
  const label = body => body.replace(/<[^>]*>/g,'').replaceAll('&amp;','&').trim();
  const articles = Array.from(page.matchAll(/<article ([^>]*)>([\s\S]*?)<\/article>/g), ([full,tag,body]) => ({
    dataset:attrs(' '+tag), id:tag.match(/id="([^"]+)"/)?.[1], full,
    card:/class="(?:project|feature)"/.test(tag),
    querySelector(sel) {
      const re = sel === 'h3' ? /<h3[^>]*>(.*?)<\/h3>/ : /class="tags">(.*?)<\/div>/;
      return {textContent:label(body.match(re)?.[1] || '')};
    },
    closest(sel) { return sel === '[id]' || (sel === '.job' && !this.card) ? this : null; }
  }));
  const marked = Array.from(page.matchAll(/<(\w+)([^>]* data-(?:fact|project)="[^"]+"[^>]*)>([\s\S]*?)<\/\1>/g),
    ([full,tag,attr,content]) => {
      const source = articles.find(a => a.full.includes(full));
      return {dataset:attrs(attr),tagName:tag.toUpperCase(), textContent:label(content),
        closest:sel => source?.closest(sel),querySelector:()=>null};
    });
  global.document = {
    getElementById(id) { return articles.find(a => a.id === id); },
    querySelectorAll(selector) {
      if (selector === '[data-fact]') return marked.filter(e => e.dataset.fact);
      if (selector.startsWith('[data-project]')) return [
        ...marked.filter(e => e.dataset.project || e.dataset.topic), ...articles.filter(a => a.card)];
      return [];
    }
  };
  for (const file of ['projects','evidence','search','conversation','flow']) {
    const path = require.resolve('../assistant/' + file + '.js');
    delete require.cache[path];
    require(path);
  }
  return window;
};

// A paragraph that holds nothing but an image becomes a numbered figure whose caption is the
// image's alt text: "图 1　Bonjour 服务". A photo's camera and exposure (exif.ts) go on a line under it.
// Someone else's picture is credited in the image's title, ![说明](图 "图：作者，CC BY 4.0 https://…"):
// the credit goes on a line of its own, a link at its end becoming 来源; the viewer shows it too.
import { defineHastPlugin } from 'satteri';

export const figures = defineHastPlugin({
  name: 'figures',
  before(_root, ctx) {
    ctx.data.figureCount = 0;
  },
  element: {
    filter: ['p'],
    visit(node: any, ctx) {
      // A row of a gallery (callouts.ts) stays a row, even with one image in it.
      if (([] as unknown[]).concat(node.properties?.className ?? []).includes('gallery-row')) return;
      const kids = (node.children ?? []).filter((c: any) => !(c.type === 'text' && !c.value.trim()));
      if (kids.length !== 1 || kids[0].type !== 'element' || kids[0].tagName !== 'img') return;
      let img = kids[0];
      const alt = String(img.properties?.alt ?? '').trim();
      const n = (ctx.data.figureCount = Number(ctx.data.figureCount) + 1);
      const el = (tag: string, className: string[], children: any[]) => ({ type: 'element', tagName: tag, properties: { className }, children });
      const t = (value: string) => ({ type: 'text', value });
      // The shooting details read from the photo's EXIF (exif.ts), on a line of their own.
      const p = img.properties ?? {};
      const camera = p['data-camera'], exposure = p['data-exposure'];
      const credit = String(p.title ?? '').trim();
      if (credit) {
        const { title: _, ...rest } = p;
        img = { ...img, properties: { ...rest, 'data-credit': credit } };
      }
      const link = /\s*(https?:\/\/\S+)$/.exec(credit);
      const creditLine = credit
        ? [el('span', ['credit'], [
            t(link ? credit.slice(0, link.index) : credit),
            ...(link ? [t(' '), { type: 'element', tagName: 'a', properties: { href: link[1] }, children: [t('来源')] }] : []),
          ])]
        : [];
      const shot = camera || exposure
        ? [el('span', ['shot'], [
            ...(camera ? [el('span', ['shot-camera'], [t(String(camera))])] : []),
            ...(exposure ? [el('span', ['shot-exposure', 'f-mono'], String(exposure).split(/\s{2,}/).map((v) => el('span', [], [t(v)])))] : []),
          ])]
        : [];
      const caption = alt || shot.length || credit
        ? [{ type: 'element', tagName: 'figcaption', properties: {}, children: [
            ...(alt ? [el('span', ['figure-number', 'f-heavy'], [t(`图 ${n}`)]), t(alt)] : []),
            ...creditLine,
            ...shot,
          ] }]
        : [];
      ctx.replaceNode(node, { type: 'element', tagName: 'figure', properties: {}, children: [img, ...caption] } as any);
    },
  },
});

// Syntax colours in the site's own palette (紫墨): ink for the code, plum for keywords, and a few
// muted inks for the rest, like a book printed in a handful of colours rather than an editor's.
// Light is for paper (#f4eee2), dark for the night page (#1c1a1d); see --code-bg in base.css.
import type { ThemeRegistrationRaw } from 'shiki';

interface Inks { ink: string; soft: string; comment: string; keyword: string; string: string; number: string; func: string; type: string; tag: string; inserted: string; deleted: string }

const theme = (name: string, type: 'light' | 'dark', c: Inks): ThemeRegistrationRaw => ({
  name, type,
  colors: { 'editor.background': '#00000000', 'editor.foreground': c.ink },
  settings: [
    { settings: { foreground: c.ink } },
    { scope: ['comment', 'punctuation.definition.comment', 'string.comment'], settings: { foreground: c.comment, fontStyle: 'italic' } },
    { scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python', 'variable.language', 'meta.preprocessor', 'keyword.control.directive', 'punctuation.definition.directive'], settings: { foreground: c.keyword } },
    { scope: ['keyword.operator', 'punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator'], settings: { foreground: c.soft } },
    { scope: ['string', 'string.quoted', 'string.template', 'markup.inline.raw', 'meta.preprocessor.string', 'string.quoted.other.lt-gt.include'], settings: { foreground: c.string } },
    { scope: ['constant.character.escape', 'string.regexp', 'constant.other.placeholder'], settings: { foreground: c.number } },
    { scope: ['constant.numeric', 'constant.language', 'constant.other', 'support.constant', 'variable.other.constant', 'entity.name.constant'], settings: { foreground: c.number } },
    { scope: ['entity.name.function', 'support.function', 'meta.function-call entity.name.function', 'variable.function'], settings: { foreground: c.func } },
    { scope: ['entity.name.type', 'entity.name.class', 'entity.name.struct', 'entity.name.namespace', 'support.type', 'support.class', 'storage.type.primitive', 'storage.type.built-in', 'entity.other.inherited-class'], settings: { foreground: c.type } },
    { scope: ['entity.name.tag', 'meta.tag', 'punctuation.definition.tag'], settings: { foreground: c.tag } },
    { scope: ['entity.other.attribute-name', 'support.type.property-name', 'meta.object-literal.key', 'variable.other.property.yaml', 'entity.name.tag.yaml'], settings: { foreground: c.func } },
    { scope: ['variable.parameter'], settings: { fontStyle: 'italic' } },
    { scope: ['markup.heading', 'entity.name.section'], settings: { foreground: c.keyword, fontStyle: 'bold' } },
    { scope: ['markup.bold'], settings: { fontStyle: 'bold' } },
    { scope: ['markup.italic'], settings: { fontStyle: 'italic' } },
    { scope: ['markup.inserted', 'punctuation.definition.inserted'], settings: { foreground: c.inserted } },
    { scope: ['markup.deleted', 'punctuation.definition.deleted'], settings: { foreground: c.deleted } },
    { scope: ['meta.diff.range', 'meta.diff.header', 'markup.changed'], settings: { foreground: c.type } },
    { scope: ['invalid'], settings: { foreground: c.deleted } },
  ],
});

export const paperLight = theme('paper-light', 'light', {
  ink: '#2a2330', soft: '#6d6270', comment: '#857a80', keyword: '#7a3b6c', string: '#4a6a3a',
  number: '#97531b', func: '#2f5178', type: '#5d4b8e', tag: '#7a3b6c', inserted: '#3d6b45', deleted: '#a3302f',
});

export const paperDark = theme('paper-dark', 'dark', {
  ink: '#e6dfe6', soft: '#aa9fab', comment: '#8f8492', keyword: '#d39bc5', string: '#acc793',
  number: '#e2b76a', func: '#9fbbe0', type: '#bda9e4', tag: '#d39bc5', inserted: '#93c49d', deleted: '#f08f86',
});

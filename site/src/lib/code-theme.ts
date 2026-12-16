// A Shiki theme in the site's palette, for code on ink. Every color is at
// least 6:1 against the background, well past AA for text.
export default {
  name: 'slab',
  type: 'dark',
  colors: {
    'editor.background': '#151b23',
    'editor.foreground': '#f1f3f6',
  },
  tokenColors: [
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { fontStyle: 'italic', foreground: '#96a1ae' },
    },
    {
      scope: [
        'entity.name.tag',
        'keyword',
        'storage',
        'storage.type',
        'keyword.control',
        'support.type.property-name.css',
      ],
      settings: { foreground: '#f08a6e' },
    },
    {
      scope: [
        'string',
        'string.quoted',
        'punctuation.definition.string',
        'constant.other.symbol',
      ],
      settings: { foreground: '#e8c27a' },
    },
    {
      scope: [
        'entity.other.attribute-name',
        'variable.parameter',
        'support.function',
        'entity.name.function',
        'entity.other.attribute-name.pseudo-class.css',
        'entity.other.attribute-name.pseudo-element.css',
      ],
      settings: { foreground: '#8db6ff' },
    },
    {
      scope: ['punctuation', 'meta.brace', 'keyword.operator'],
      settings: { foreground: '#c0c8d2' },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'support.constant'],
      settings: { foreground: '#e8c27a' },
    },
  ],
};

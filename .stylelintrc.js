/** @type {import('stylelint').Config} */
export default {
  customSyntax: 'postcss-lit',
  extends: ['stylelint-config-standard', 'stylelint-prettier/recommended'],
  plugins: [
    'stylelint-use-nesting',
    'stylelint-use-logical',
    'stylelint-order',
    './dist/stylelint/plugin.js',
  ],
  rules: {
    // https://github.com/w3c/csswg-drafts/issues/9496
    'csstools/use-nesting': ['always', { except: [/^:host/] }],
    'csstools/use-logical': 'always',
    // We prefer using the longhand properties rather than
    // shorthand as they're more explicit.
    'declaration-block-no-redundant-longhand-properties': null,
    'no-descending-specificity': null,
    'order/properties-alphabetical-order': true,
    'prettier/prettier': true,
    'slab/no-unprefixed-private-custom-property': true,
    // Most of our CSS custom properties follow this format:
    //
    // --slab-{collection}-{category*}-{scope*}-{property}-{variant*}--{state*}
    //   * = optional
    //
    // `--state` is not supported by default with this
    // rule, so we have to extend it. The regex applies to
    // the input after the initial `--`.
    //
    // We can't add `slab` to this regex, because
    // it's not always applicable. In cases where we're
    // using component-scoped private custom properties,
    // they do not contain the `--slab-` prefix.
    'custom-property-pattern': '^[a-z]+(-[a-z0-9]+)*(-{1,2}[a-z0-9]+)*$',
    // Text follows the reader's font size setting, which pixels ignore, so
    // its sizes are in rem or em. Pixels are for hairlines and shadows.
    'declaration-property-unit-disallowed-list': {
      'font-size': ['px', 'pt'],
      'line-height': ['px', 'pt'],
    },
    // Breakpoints in rem move with the reader's font size, so a layout made
    // for wide screens doesn't squeeze text that's been made larger.
    'media-feature-name-unit-allowed-list': {
      '/^(min-|max-)?(width|height|inline-size|block-size)$/': ['rem', 'em'],
    },
  },
  overrides: [
    {
      // Slab ships no visual styles, so a component's own CSS may only select
      // what a consumer restyling it from outside can select too. The styled
      // components are held to it as well, to show that a design needs
      // nothing more.
      files: ['src/*.styles.ts', 'src/styled/*.styles.ts'],
      rules: {
        'slab/no-private-selectors': true,
      },
    },
  ],
};

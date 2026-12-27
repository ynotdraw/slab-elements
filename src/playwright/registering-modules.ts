import customElements from '../../custom-elements.json' with { type: 'json' };

// Each tag and the module that registers it. Digging through the manifest is
// necessary because a part's tag doesn't map directly to its filename:
// `slab-button-group-button`, for example, is registered by
// `button-group.button.ts` rather than `button-group-button.ts`.
const registeringModules: Record<string, string> = {};

for (const module of customElements.modules) {
  for (const { kind, name } of module.exports) {
    if (kind === 'custom-element-definition') {
      registeringModules[name] = '/' + module.path;
    }
  }
}

export default registeringModules;

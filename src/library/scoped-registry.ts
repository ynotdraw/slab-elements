/**
 * A scoped custom element registry for the Slab elements an element renders
 * in its shadow root, such as the Calendar in Date Picker, so they work
 * whether or not their tags are registered globally. Class-only imports
 * register nothing, and the tag may be another version's.
 *
 * Each element is registered as a subclass of its own, so the registry
 * doesn't share a constructor with the global one or with another scoped
 * registry. `instanceof` still holds.
 *
 * Where scoped registries aren't supported, `new CustomElementRegistry()`
 * throws, and the shadow root falls back to the global registry. The
 * registering module of the element that renders them registers them there.
 */
export default function scopedRegistry(
  elements: Record<string, typeof HTMLElement>,
): {
  creationScope?: { importNode(node: Node, deep?: boolean): Node };
  shadowRootOptions: Partial<ShadowRootInit>;
} {
  let registry: CustomElementRegistry;

  try {
    registry = new CustomElementRegistry();
  } catch {
    return { shadowRootOptions: {} };
  }

  for (const [tag, element] of Object.entries(elements)) {
    registry.define(tag, class extends element {});
  }

  return {
    // Lit clones each template with `document.importNode()`, which gives the
    // clone the document's registry rather than the shadow root's, so the
    // elements in it would never upgrade. This clones with the scoped one.
    creationScope: {
      importNode(node: Node, deep?: boolean) {
        return document.importNode(node, {
          customElementRegistry: registry,
          selfOnly: !deep,
        });
      },
    },
    shadowRootOptions: { customElementRegistry: registry },
  };
}

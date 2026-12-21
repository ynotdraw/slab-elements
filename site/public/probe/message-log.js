// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/css-tag.js
var e = globalThis,
  t =
    e.ShadowRoot &&
    (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) &&
    'adoptedStyleSheets' in Document.prototype &&
    'replace' in CSSStyleSheet.prototype,
  n = Symbol(),
  r = /* @__PURE__ */ new WeakMap(),
  i = class {
    constructor(e, t, r) {
      if (((this._$cssResult$ = !0), r !== n))
        throw Error(
          'CSSResult is not constructable. Use `unsafeCSS` or `css` instead.',
        );
      ((this.cssText = e), (this.t = t));
    }
    get styleSheet() {
      let e = this.o,
        n = this.t;
      if (t && e === void 0) {
        let t = n !== void 0 && n.length === 1;
        (t && (e = r.get(n)),
          e === void 0 &&
            ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText),
            t && r.set(n, e)));
      }
      return e;
    }
    toString() {
      return this.cssText;
    }
  },
  a = (e) => new i(typeof e == 'string' ? e : e + '', void 0, n),
  o = (e, ...t) =>
    new i(
      e.length === 1
        ? e[0]
        : t.reduce(
            (t, n, r) =>
              t +
              ((e) => {
                if (!0 === e._$cssResult$) return e.cssText;
                if (typeof e == 'number') return e;
                throw Error(
                  "Value passed to 'css' function must be a 'css' function result: " +
                    e +
                    ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.",
                );
              })(n) +
              e[r + 1],
            e[0],
          ),
      e,
      n,
    ),
  s = (n, r) => {
    if (t)
      n.adoptedStyleSheets = r.map((e) =>
        e instanceof CSSStyleSheet ? e : e.styleSheet,
      );
    else
      for (let t of r) {
        let r = document.createElement('style'),
          i = e.litNonce;
        (i !== void 0 && r.setAttribute('nonce', i),
          (r.textContent = t.cssText),
          n.appendChild(r));
      }
  },
  c = t
    ? (e) => e
    : (e) =>
        e instanceof CSSStyleSheet
          ? ((e) => {
              let t = '';
              for (let n of e.cssRules) t += n.cssText;
              return a(t);
            })(e)
          : e,
  {
    is: l,
    defineProperty: u,
    getOwnPropertyDescriptor: ee,
    getOwnPropertyNames: te,
    getOwnPropertySymbols: ne,
    getPrototypeOf: re,
  } = Object,
  d = globalThis,
  ie = d.trustedTypes,
  ae = ie ? ie.emptyScript : '',
  oe = d.reactiveElementPolyfillSupport,
  f = (e, t) => e,
  p = {
    toAttribute(e, t) {
      switch (t) {
        case Boolean:
          e = e ? ae : null;
          break;
        case Object:
        case Array:
          e = e == null ? e : JSON.stringify(e);
      }
      return e;
    },
    fromAttribute(e, t) {
      let n = e;
      switch (t) {
        case Boolean:
          n = e !== null;
          break;
        case Number:
          n = e === null ? null : Number(e);
          break;
        case Object:
        case Array:
          try {
            n = JSON.parse(e);
          } catch {
            n = null;
          }
      }
      return n;
    },
  },
  se = (e, t) => !l(e, t),
  ce = {
    attribute: !0,
    type: String,
    converter: p,
    reflect: !1,
    useDefault: !1,
    hasChanged: se,
  };
((Symbol.metadata ??= Symbol('metadata')),
  (d.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap()));
var m = class extends HTMLElement {
  static addInitializer(e) {
    (this._$Ei(), (this.l ??= []).push(e));
  }
  static get observedAttributes() {
    return (this.finalize(), this._$Eh && [...this._$Eh.keys()]);
  }
  static createProperty(e, t = ce) {
    if (
      (t.state && (t.attribute = !1),
      this._$Ei(),
      this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0),
      this.elementProperties.set(e, t),
      !t.noAccessor)
    ) {
      let n = Symbol(),
        r = this.getPropertyDescriptor(e, n, t);
      r !== void 0 && u(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, n) {
    let { get: r, set: i } = ee(this.prototype, e) ?? {
      get() {
        return this[t];
      },
      set(e) {
        this[t] = e;
      },
    };
    return {
      get: r,
      set(t) {
        let a = r?.call(this);
        (i?.call(this, t), this.requestUpdate(e, a, n));
      },
      configurable: !0,
      enumerable: !0,
    };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? ce;
  }
  static _$Ei() {
    if (this.hasOwnProperty(f('elementProperties'))) return;
    let e = re(this);
    (e.finalize(),
      e.l !== void 0 && (this.l = [...e.l]),
      (this.elementProperties = new Map(e.elementProperties)));
  }
  static finalize() {
    if (this.hasOwnProperty(f('finalized'))) return;
    if (
      ((this.finalized = !0), this._$Ei(), this.hasOwnProperty(f('properties')))
    ) {
      let e = this.properties,
        t = [...te(e), ...ne(e)];
      for (let n of t) this.createProperty(n, e[n]);
    }
    let e = this[Symbol.metadata];
    if (e !== null) {
      let t = litPropertyMetadata.get(e);
      if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (let [e, t] of this.elementProperties) {
      let n = this._$Eu(e, t);
      n !== void 0 && this._$Eh.set(n, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    let t = [];
    if (Array.isArray(e)) {
      let n = new Set(e.flat(1 / 0).reverse());
      for (let e of n) t.unshift(c(e));
    } else e !== void 0 && t.push(c(e));
    return t;
  }
  static _$Eu(e, t) {
    let n = t.attribute;
    return !1 === n
      ? void 0
      : typeof n == 'string'
        ? n
        : typeof e == 'string'
          ? e.toLowerCase()
          : void 0;
  }
  constructor() {
    (super(),
      (this._$Ep = void 0),
      (this.isUpdatePending = !1),
      (this.hasUpdated = !1),
      (this._$Em = null),
      this._$Ev());
  }
  _$Ev() {
    ((this._$ES = new Promise((e) => (this.enableUpdating = e))),
      (this._$AL = /* @__PURE__ */ new Map()),
      this._$E_(),
      this.requestUpdate(),
      this.constructor.l?.forEach((e) => e(this)));
  }
  addController(e) {
    ((this._$EO ??= /* @__PURE__ */ new Set()).add(e),
      this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.());
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    let e = /* @__PURE__ */ new Map(),
      t = this.constructor.elementProperties;
    for (let n of t.keys())
      this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    let e =
      this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return (s(e, this.constructor.elementStyles), e);
  }
  connectedCallback() {
    ((this.renderRoot ??= this.createRenderRoot()),
      this.enableUpdating(!0),
      this._$EO?.forEach((e) => e.hostConnected?.()));
  }
  enableUpdating(e) {}
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, n) {
    this._$AK(e, n);
  }
  _$ET(e, t) {
    let n = this.constructor.elementProperties.get(e),
      r = this.constructor._$Eu(e, n);
    if (r !== void 0 && !0 === n.reflect) {
      let i = (
        n.converter?.toAttribute === void 0 ? p : n.converter
      ).toAttribute(t, n.type);
      ((this._$Em = e),
        i == null ? this.removeAttribute(r) : this.setAttribute(r, i),
        (this._$Em = null));
    }
  }
  _$AK(e, t) {
    let n = this.constructor,
      r = n._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      let e = n.getPropertyOptions(r),
        i =
          typeof e.converter == 'function'
            ? { fromAttribute: e.converter }
            : e.converter?.fromAttribute === void 0
              ? p
              : e.converter;
      this._$Em = r;
      let a = i.fromAttribute(t, e.type);
      ((this[r] = a ?? this._$Ej?.get(r) ?? a), (this._$Em = null));
    }
  }
  requestUpdate(e, t, n, r = !1, i) {
    if (e !== void 0) {
      let a = this.constructor;
      if (
        (!1 === r && (i = this[e]),
        (n ??= a.getPropertyOptions(e)),
        !(
          (n.hasChanged ?? se)(i, t) ||
          (n.useDefault &&
            n.reflect &&
            i === this._$Ej?.get(e) &&
            !this.hasAttribute(a._$Eu(e, n)))
        ))
      )
        return;
      this.C(e, t, n);
    }
    !1 === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
    (n &&
      !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) &&
      (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0)) ||
      (this._$AL.has(e) ||
        (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)),
      !0 === r &&
        this._$Em !== e &&
        (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (e) {
      Promise.reject(e);
    }
    let e = this.scheduleUpdate();
    return (e != null && (await e), !this.isUpdatePending);
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (((this.renderRoot ??= this.createRenderRoot()), this._$Ep)) {
        for (let [e, t] of this._$Ep) this[e] = t;
        this._$Ep = void 0;
      }
      let e = this.constructor.elementProperties;
      if (e.size > 0)
        for (let [t, n] of e) {
          let { wrapped: e } = n,
            r = this[t];
          !0 !== e ||
            this._$AL.has(t) ||
            r === void 0 ||
            this.C(t, void 0, n, r);
        }
    }
    let e = !1,
      t = this._$AL;
    try {
      ((e = this.shouldUpdate(t)),
        e
          ? (this.willUpdate(t),
            this._$EO?.forEach((e) => e.hostUpdate?.()),
            this.update(t))
          : this._$EM());
    } catch (t) {
      throw ((e = !1), this._$EM(), t);
    }
    e && this._$AE(t);
  }
  willUpdate(e) {}
  _$AE(e) {
    (this._$EO?.forEach((e) => e.hostUpdated?.()),
      this.hasUpdated || ((this.hasUpdated = !0), this.firstUpdated(e)),
      this.updated(e));
  }
  _$EM() {
    ((this._$AL = /* @__PURE__ */ new Map()), (this.isUpdatePending = !1));
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    ((this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e]))),
      this._$EM());
  }
  updated(e) {}
  firstUpdated(e) {}
};
((m.elementStyles = []),
  (m.shadowRootOptions = { mode: 'open' }),
  (m[f('elementProperties')] = /* @__PURE__ */ new Map()),
  (m[f('finalized')] = /* @__PURE__ */ new Map()),
  oe?.({ ReactiveElement: m }),
  (d.reactiveElementVersions ??= []).push('2.1.2'));
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var le = globalThis,
  ue = (e) => e,
  h = le.trustedTypes,
  de = h ? h.createPolicy('lit-html', { createHTML: (e) => e }) : void 0,
  fe = '$lit$',
  g = `lit$${Math.random().toFixed(9).slice(2)}$`,
  pe = '?' + g,
  me = `<${pe}>`,
  _ = document,
  v = () => _.createComment(''),
  y = (e) => e === null || (typeof e != 'object' && typeof e != 'function'),
  he = Array.isArray,
  ge = (e) => he(e) || typeof e?.[Symbol.iterator] == 'function',
  _e = '[ 	\n\f\r]',
  b = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,
  ve = /-->/g,
  ye = />/g,
  x = RegExp(
    `>|${_e}(?:([^\\s"'>=/]+)(${_e}*=${_e}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,
    'g',
  ),
  be = /'/g,
  xe = /"/g,
  Se = /^(?:script|style|textarea|title)$/i,
  S = (
    (e) =>
    (t, ...n) => ({
      _$litType$: e,
      strings: t,
      values: n,
    })
  )(1),
  C = Symbol.for('lit-noChange'),
  w = Symbol.for('lit-nothing'),
  Ce = /* @__PURE__ */ new WeakMap(),
  T = _.createTreeWalker(_, 129);
function we(e, t) {
  if (!he(e) || !e.hasOwnProperty('raw'))
    throw Error('invalid template strings array');
  return de === void 0 ? t : de.createHTML(t);
}
var Te = (e, t) => {
    let n = e.length - 1,
      r = [],
      i,
      a = t === 2 ? '<svg>' : t === 3 ? '<math>' : '',
      o = b;
    for (let t = 0; t < n; t++) {
      let n = e[t],
        s,
        c,
        l = -1,
        u = 0;
      for (; u < n.length && ((o.lastIndex = u), (c = o.exec(n)), c !== null);)
        ((u = o.lastIndex),
          o === b
            ? c[1] === '!--'
              ? (o = ve)
              : c[1] === void 0
                ? c[2] === void 0
                  ? c[3] !== void 0 && (o = x)
                  : (Se.test(c[2]) && (i = RegExp('</' + c[2], 'g')), (o = x))
                : (o = ye)
            : o === x
              ? c[0] === '>'
                ? ((o = i ?? b), (l = -1))
                : c[1] === void 0
                  ? (l = -2)
                  : ((l = o.lastIndex - c[2].length),
                    (s = c[1]),
                    (o = c[3] === void 0 ? x : c[3] === '"' ? xe : be))
              : o === xe || o === be
                ? (o = x)
                : o === ve || o === ye
                  ? (o = b)
                  : ((o = x), (i = void 0)));
      let ee = o === x && e[t + 1].startsWith('/>') ? ' ' : '';
      a +=
        o === b
          ? n + me
          : l >= 0
            ? (r.push(s), n.slice(0, l) + fe + n.slice(l) + g + ee)
            : n + g + (l === -2 ? t : ee);
    }
    return [
      we(
        e,
        a + (e[n] || '<?>') + (t === 2 ? '</svg>' : t === 3 ? '</math>' : ''),
      ),
      r,
    ];
  },
  Ee = class e {
    constructor({ strings: t, _$litType$: n }, r) {
      let i;
      this.parts = [];
      let a = 0,
        o = 0,
        s = t.length - 1,
        c = this.parts,
        [l, u] = Te(t, n);
      if (
        ((this.el = e.createElement(l, r)),
        (T.currentNode = this.el.content),
        n === 2 || n === 3)
      ) {
        let e = this.el.content.firstChild;
        e.replaceWith(...e.childNodes);
      }
      for (; (i = T.nextNode()) !== null && c.length < s;) {
        if (i.nodeType === 1) {
          if (i.hasAttributes())
            for (let e of i.getAttributeNames())
              if (e.endsWith(fe)) {
                let t = u[o++],
                  n = i.getAttribute(e).split(g),
                  r = /([.?@])?(.*)/.exec(t);
                (c.push({
                  type: 1,
                  index: a,
                  name: r[2],
                  strings: n,
                  ctor:
                    r[1] === '.'
                      ? Oe
                      : r[1] === '?'
                        ? ke
                        : r[1] === '@'
                          ? Ae
                          : O,
                }),
                  i.removeAttribute(e));
              } else
                e.startsWith(g) &&
                  (c.push({
                    type: 6,
                    index: a,
                  }),
                  i.removeAttribute(e));
          if (Se.test(i.tagName)) {
            let e = i.textContent.split(g),
              t = e.length - 1;
            if (t > 0) {
              i.textContent = h ? h.emptyScript : '';
              for (let n = 0; n < t; n++)
                (i.append(e[n], v()),
                  T.nextNode(),
                  c.push({
                    type: 2,
                    index: ++a,
                  }));
              i.append(e[t], v());
            }
          }
        } else if (i.nodeType === 8) {
          if (i.data === pe)
            c.push({
              type: 2,
              index: a,
            });
          else {
            let e = -1;
            for (; (e = i.data.indexOf(g, e + 1)) !== -1;)
              (c.push({
                type: 7,
                index: a,
              }),
                (e += g.length - 1));
          }
        }
        a++;
      }
    }
    static createElement(e, t) {
      let n = _.createElement('template');
      return ((n.innerHTML = e), n);
    }
  };
function E(e, t, n = e, r) {
  if (t === C) return t;
  let i = r === void 0 ? n._$Cl : n._$Co?.[r],
    a = y(t) ? void 0 : t._$litDirective$;
  return (
    i?.constructor !== a &&
      (i?._$AO?.(!1),
      a === void 0 ? (i = void 0) : ((i = new a(e)), i._$AT(e, n, r)),
      r === void 0 ? (n._$Cl = i) : ((n._$Co ??= [])[r] = i)),
    i !== void 0 && (t = E(e, i._$AS(e, t.values), i, r)),
    t
  );
}
var De = class {
    constructor(e, t) {
      ((this._$AV = []),
        (this._$AN = void 0),
        (this._$AD = e),
        (this._$AM = t));
    }
    get parentNode() {
      return this._$AM.parentNode;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    u(e) {
      let {
          el: { content: t },
          parts: n,
        } = this._$AD,
        r = (e?.creationScope ?? _).importNode(t, !0);
      T.currentNode = r;
      let i = T.nextNode(),
        a = 0,
        o = 0,
        s = n[0];
      for (; s !== void 0;) {
        if (a === s.index) {
          let t;
          (s.type === 2
            ? (t = new D(i, i.nextSibling, this, e))
            : s.type === 1
              ? (t = new s.ctor(i, s.name, s.strings, this, e))
              : s.type === 6 && (t = new je(i, this, e)),
            this._$AV.push(t),
            (s = n[++o]));
        }
        a !== s?.index && ((i = T.nextNode()), a++);
      }
      return ((T.currentNode = _), r);
    }
    p(e) {
      let t = 0;
      for (let n of this._$AV)
        (n !== void 0 &&
          (n.strings === void 0
            ? n._$AI(e[t])
            : (n._$AI(e, n, t), (t += n.strings.length - 2))),
          t++);
    }
  },
  D = class e {
    get _$AU() {
      return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(e, t, n, r) {
      ((this.type = 2),
        (this._$AH = w),
        (this._$AN = void 0),
        (this._$AA = e),
        (this._$AB = t),
        (this._$AM = n),
        (this.options = r),
        (this._$Cv = r?.isConnected ?? !0));
    }
    get parentNode() {
      let e = this._$AA.parentNode,
        t = this._$AM;
      return (t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e);
    }
    get startNode() {
      return this._$AA;
    }
    get endNode() {
      return this._$AB;
    }
    _$AI(e, t = this) {
      ((e = E(this, e, t)),
        y(e)
          ? e === w || e == null || e === ''
            ? (this._$AH !== w && this._$AR(), (this._$AH = w))
            : e !== this._$AH && e !== C && this._(e)
          : e._$litType$ === void 0
            ? e.nodeType === void 0
              ? ge(e)
                ? this.k(e)
                : this._(e)
              : this.T(e)
            : this.$(e));
    }
    O(e) {
      return this._$AA.parentNode.insertBefore(e, this._$AB);
    }
    T(e) {
      this._$AH !== e && (this._$AR(), (this._$AH = this.O(e)));
    }
    _(e) {
      (this._$AH !== w && y(this._$AH)
        ? (this._$AA.nextSibling.data = e)
        : this.T(_.createTextNode(e)),
        (this._$AH = e));
    }
    $(e) {
      let { values: t, _$litType$: n } = e,
        r =
          typeof n == 'number'
            ? this._$AC(e)
            : (n.el === void 0 &&
                (n.el = Ee.createElement(we(n.h, n.h[0]), this.options)),
              n);
      if (this._$AH?._$AD === r) this._$AH.p(t);
      else {
        let e = new De(r, this),
          n = e.u(this.options);
        (e.p(t), this.T(n), (this._$AH = e));
      }
    }
    _$AC(e) {
      let t = Ce.get(e.strings);
      return (t === void 0 && Ce.set(e.strings, (t = new Ee(e))), t);
    }
    k(t) {
      he(this._$AH) || ((this._$AH = []), this._$AR());
      let n = this._$AH,
        r,
        i = 0;
      for (let a of t)
        (i === n.length
          ? n.push((r = new e(this.O(v()), this.O(v()), this, this.options)))
          : (r = n[i]),
          r._$AI(a),
          i++);
      i < n.length && (this._$AR(r && r._$AB.nextSibling, i), (n.length = i));
    }
    _$AR(e = this._$AA.nextSibling, t) {
      for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
        let t = ue(e).nextSibling;
        (ue(e).remove(), (e = t));
      }
    }
    setConnected(e) {
      this._$AM === void 0 && ((this._$Cv = e), this._$AP?.(e));
    }
  },
  O = class {
    get tagName() {
      return this.element.tagName;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    constructor(e, t, n, r, i) {
      ((this.type = 1),
        (this._$AH = w),
        (this._$AN = void 0),
        (this.element = e),
        (this.name = t),
        (this._$AM = r),
        (this.options = i),
        n.length > 2 || n[0] !== '' || n[1] !== ''
          ? ((this._$AH = Array(n.length - 1).fill(
              /* @__PURE__ */ new String(),
            )),
            (this.strings = n))
          : (this._$AH = w));
    }
    _$AI(e, t = this, n, r) {
      let i = this.strings,
        a = !1;
      if (i === void 0)
        ((e = E(this, e, t, 0)),
          (a = !y(e) || (e !== this._$AH && e !== C)),
          a && (this._$AH = e));
      else {
        let r = e,
          o,
          s;
        for (e = i[0], o = 0; o < i.length - 1; o++)
          ((s = E(this, r[n + o], t, o)),
            s === C && (s = this._$AH[o]),
            (a ||= !y(s) || s !== this._$AH[o]),
            s === w ? (e = w) : e !== w && (e += (s ?? '') + i[o + 1]),
            (this._$AH[o] = s));
      }
      a && !r && this.j(e);
    }
    j(e) {
      e === w
        ? this.element.removeAttribute(this.name)
        : this.element.setAttribute(this.name, e ?? '');
    }
  },
  Oe = class extends O {
    constructor() {
      (super(...arguments), (this.type = 3));
    }
    j(e) {
      this.element[this.name] = e === w ? void 0 : e;
    }
  },
  ke = class extends O {
    constructor() {
      (super(...arguments), (this.type = 4));
    }
    j(e) {
      this.element.toggleAttribute(this.name, !!e && e !== w);
    }
  },
  Ae = class extends O {
    constructor(e, t, n, r, i) {
      (super(e, t, n, r, i), (this.type = 5));
    }
    _$AI(e, t = this) {
      if ((e = E(this, e, t, 0) ?? w) === C) return;
      let n = this._$AH,
        r =
          (e === w && n !== w) ||
          e.capture !== n.capture ||
          e.once !== n.once ||
          e.passive !== n.passive,
        i = e !== w && (n === w || r);
      (r && this.element.removeEventListener(this.name, this, n),
        i && this.element.addEventListener(this.name, this, e),
        (this._$AH = e));
    }
    handleEvent(e) {
      typeof this._$AH == 'function'
        ? this._$AH.call(this.options?.host ?? this.element, e)
        : this._$AH.handleEvent(e);
    }
  },
  je = class {
    constructor(e, t, n) {
      ((this.element = e),
        (this.type = 6),
        (this._$AN = void 0),
        (this._$AM = t),
        (this.options = n));
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    _$AI(e) {
      E(this, e);
    }
  },
  Me = {
    M: fe,
    P: g,
    A: pe,
    C: 1,
    L: Te,
    R: De,
    D: ge,
    V: E,
    I: D,
    H: O,
    N: ke,
    U: Ae,
    B: Oe,
    F: je,
  };
((0, le.litHtmlPolyfillSupport)?.(Ee, D),
  (le.litHtmlVersions ??= []).push('3.3.3'));
var Ne = (e, t, n) => {
    let r = n?.renderBefore ?? t,
      i = r._$litPart$;
    if (i === void 0) {
      let e = n?.renderBefore ?? null;
      r._$litPart$ = i = new D(t.insertBefore(v(), e), e, void 0, n ?? {});
    }
    return (i._$AI(e), i);
  },
  Pe = globalThis,
  k = class extends m {
    constructor() {
      (super(...arguments),
        (this.renderOptions = { host: this }),
        (this._$Do = void 0));
    }
    createRenderRoot() {
      let e = super.createRenderRoot();
      return ((this.renderOptions.renderBefore ??= e.firstChild), e);
    }
    update(e) {
      let t = this.render();
      (this.hasUpdated || (this.renderOptions.isConnected = this.isConnected),
        super.update(e),
        (this._$Do = Ne(t, this.renderRoot, this.renderOptions)));
    }
    connectedCallback() {
      (super.connectedCallback(), this._$Do?.setConnected(!0));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this._$Do?.setConnected(!1));
    }
    render() {
      return C;
    }
  };
((k._$litElement$ = !0),
  (k.finalized = !0),
  Pe.litElementHydrateSupport?.({ LitElement: k }),
  (0, Pe.litElementPolyfillSupport)?.({ LitElement: k }),
  (Pe.litElementVersions ??= []).push('4.2.2'));
// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/decorators/custom-element.js
var Fe = (e) => (t, n) => {
    n === void 0
      ? customElements.define(e, t)
      : n.addInitializer(() => {
          customElements.define(e, t);
        });
  },
  Ie = {
    attribute: !0,
    type: String,
    converter: p,
    reflect: !1,
    hasChanged: se,
  },
  Le = (e = Ie, t, n) => {
    let { kind: r, metadata: i } = n,
      a = globalThis.litPropertyMetadata.get(i);
    if (
      (a === void 0 &&
        globalThis.litPropertyMetadata.set(i, (a = /* @__PURE__ */ new Map())),
      r === 'setter' && ((e = Object.create(e)).wrapped = !0),
      a.set(n.name, e),
      r === 'accessor')
    ) {
      let { name: r } = n;
      return {
        set(n) {
          let i = t.get.call(this);
          (t.set.call(this, n), this.requestUpdate(r, i, e, !0, n));
        },
        init(t) {
          return (t !== void 0 && this.C(r, void 0, e, t), t);
        },
      };
    }
    if (r === 'setter') {
      let { name: r } = n;
      return function (n) {
        let i = this[r];
        (t.call(this, n), this.requestUpdate(r, i, e, !0, n));
      };
    }
    throw Error('Unsupported decorator location: ' + r);
  };
function A(e) {
  return (t, n) =>
    typeof n == 'object'
      ? Le(e, t, n)
      : ((e, t, n) => {
          let r = t.hasOwnProperty(n);
          return (
            t.constructor.createProperty(n, e),
            r ? Object.getOwnPropertyDescriptor(t, n) : void 0
          );
        })(e, t, n);
}
// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/decorators/state.js
function j(e) {
  return A({
    ...e,
    state: !0,
    attribute: !1,
  });
}
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/if-defined.js
var M = (e) => e ?? w,
  { I: Re } = Me,
  ze = (e) => e.strings === void 0,
  Be = {
    ATTRIBUTE: 1,
    CHILD: 2,
    PROPERTY: 3,
    BOOLEAN_ATTRIBUTE: 4,
    EVENT: 5,
    ELEMENT: 6,
  },
  Ve =
    (e) =>
    (...t) => ({
      _$litDirective$: e,
      values: t,
    }),
  He = class {
    constructor(e) {}
    get _$AU() {
      return this._$AM._$AU;
    }
    _$AT(e, t, n) {
      ((this._$Ct = e), (this._$AM = t), (this._$Ci = n));
    }
    _$AS(e, t) {
      return this.update(e, t);
    }
    update(e, t) {
      return this.render(...t);
    }
  },
  N = (e, t) => {
    let n = e._$AN;
    if (n === void 0) return !1;
    for (let e of n) (e._$AO?.(t, !1), N(e, t));
    return !0;
  },
  P = (e) => {
    let t, n;
    do {
      if ((t = e._$AM) === void 0) break;
      ((n = t._$AN), n.delete(e), (e = t));
    } while (n?.size === 0);
  },
  Ue = (e) => {
    for (let t; (t = e._$AM); e = t) {
      let n = t._$AN;
      if (n === void 0) t._$AN = n = /* @__PURE__ */ new Set();
      else if (n.has(e)) break;
      (n.add(e), Ke(t));
    }
  };
function We(e) {
  this._$AN === void 0 ? (this._$AM = e) : (P(this), (this._$AM = e), Ue(this));
}
function Ge(e, t = !1, n = 0) {
  let r = this._$AH,
    i = this._$AN;
  if (i !== void 0 && i.size !== 0) {
    if (t) {
      if (Array.isArray(r))
        for (let e = n; e < r.length; e++) (N(r[e], !1), P(r[e]));
      else r != null && (N(r, !1), P(r));
    } else N(this, e);
  }
}
var Ke = (e) => {
    e.type == Be.CHILD && ((e._$AP ??= Ge), (e._$AQ ??= We));
  },
  qe = class extends He {
    constructor() {
      (super(...arguments), (this._$AN = void 0));
    }
    _$AT(e, t, n) {
      (super._$AT(e, t, n), Ue(this), (this.isConnected = e._$AU));
    }
    _$AO(e, t = !0) {
      (e !== this.isConnected &&
        ((this.isConnected = e),
        e ? this.reconnected?.() : this.disconnected?.()),
        t && (N(this, e), P(this)));
    }
    setValue(e) {
      if (ze(this._$Ct)) this._$Ct._$AI(e, this);
      else {
        let t = [...this._$Ct._$AH];
        ((t[this._$Ci] = e), this._$Ct._$AI(t, this, 0));
      }
    }
    disconnected() {}
    reconnected() {}
  },
  F = () => new Je(),
  Je = class {},
  Ye = /* @__PURE__ */ new WeakMap(),
  I = Ve(
    class extends qe {
      render(e) {
        return w;
      }
      update(e, [t]) {
        let n = t !== this.G;
        return (
          n && this.rt(void 0),
          (n || this.lt !== this.ct) &&
            ((this.G = t),
            (this.ht = e.options?.host),
            this.rt((this.ct = e.element))),
          w
        );
      }
      rt(e) {
        if (this.G !== void 0) {
          if ((this.isConnected || (e = void 0), typeof this.G == 'function')) {
            let t = this.ht ?? globalThis,
              n = Ye.get(t);
            (n === void 0 &&
              ((n = /* @__PURE__ */ new WeakMap()), Ye.set(t, n)),
              n.get(this.G) !== void 0 && this.G.call(this.ht, void 0),
              n.set(this.G, e),
              e !== void 0 && this.G.call(this.ht, e));
          } else this.G.value = e;
        }
      }
      get lt() {
        return typeof this.G == 'function'
          ? Ye.get(this.ht ?? globalThis)?.get(this.G)
          : this.G?.value;
      }
      disconnected() {
        this.lt === this.ct && this.rt(void 0);
      }
      reconnected() {
        this.rt(this.ct);
      }
    },
  ),
  Xe = Symbol.for('slab.announcer'),
  Ze = 7e3,
  Qe = 100;
function $e(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('dialog');
    if (e?.matches(':modal')) return e;
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return null;
}
function et(e) {
  let t = document.createElement('div');
  return (
    (t.dataset.slabAnnouncer = e),
    t.setAttribute('aria-live', e),
    t.setAttribute('aria-relevant', 'additions'),
    (t.style.cssText =
      'block-size: 1px; border-width: 0; clip: rect(0, 0, 0, 0); inline-size: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; white-space: nowrap'),
    t
  );
}
function tt(e) {
  let t = e[Xe];
  if (t?.polite.isConnected)
    return {
      isNew: !1,
      regions: t,
    };
  let n = {
    assertive: et('assertive'),
    polite: et('polite'),
  };
  return (
    e.append(n.polite, n.assertive),
    (e[Xe] = n),
    {
      isNew: !0,
      regions: n,
    }
  );
}
function nt(e, { notifier: t, politeness: n = 'polite', source: r } = {}) {
  if (e.trim() === '') return;
  let i = t ?? r ?? document;
  if (i.ariaNotify) {
    i.ariaNotify(e, { priority: n === 'assertive' ? 'high' : 'normal' });
    return;
  }
  let { isNew: a, regions: o } = tt($e(r) ?? document.body),
    s = o[n],
    c = document.createElement('div');
  ((c.textContent = e),
    setTimeout(
      () => {
        (s.append(c),
          setTimeout(() => {
            c.remove();
          }, Ze));
      },
      a ? Qe : 0,
    ));
}
// dist/library/is-webkit.js
function rt() {
  let { userAgent: e } = navigator;
  return e.includes('AppleWebKit') && !e.includes('Chrome/');
}
// dist/library/required.js
var it =
    'location' in globalThis &&
    ['localhost', '127.0.0.1'].some((e) =>
      globalThis.location.host.includes(e),
    ),
  at = class {
    hostUpdate() {
      if ((this.#e[this.#t] === void 0 || this.#e[this.#t] === null) && it)
        throw TypeError(
          `Expected ${this.#n} to have a \`${this.#t}\` property.`,
        );
    }
    constructor(e, t, n) {
      (e.addController(this), (this.#e = e), (this.#t = t), (this.#n = n));
    }
    #e;
    #t;
    #n;
  };
function ot(e, t) {
  Object.prototype.isPrototypeOf.call(m, e.constructor) &&
    e.constructor.addInitializer((n) => {
      new at(n, t, e.constructor.name);
    });
}
// dist/library/version.js
var L = { version: '1.5.0' },
  st = { messageLogLatest: 'Jump to latest' },
  ct = Symbol.for('slab.strings');
function lt() {
  let e = globalThis;
  return ((e[ct] ??= /* @__PURE__ */ new Map()), e[ct]);
}
function ut(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('[lang]:not([lang=""])')?.getAttribute('lang');
    if (e) return e.toLowerCase();
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return '';
}
function dt(e, t) {
  let n = ut(e),
    [r] = n.split('-', 1);
  return {
    ...t,
    ...lt().get(String(r)),
    ...lt().get(n),
  };
}
var ft = class {
    get value() {
      return dt(this.#t, this.#e);
    }
    hostConnected() {
      globalThis.addEventListener('slab-strings-change', this.#n);
    }
    hostDisconnected() {
      globalThis.removeEventListener('slab-strings-change', this.#n);
    }
    constructor(e, t) {
      ((this.#t = e), (this.#e = t), e.addController(this));
    }
    #e;
    #t;
    #n = () => {
      this.#t.requestUpdate();
    };
  },
  pt = o`
  /*
    Functional, not visual. The log takes what height the host has, and
    scrolls within it, with the button after it.
  */
  :host {
    display: flex;
    flex-direction: column;
  }

  [part~='log'] {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow-y: auto;
  }
`,
  R = function (e, t, n, r) {
    var i = arguments.length,
      a =
        i < 3
          ? t
          : r === null
            ? (r = Object.getOwnPropertyDescriptor(t, n))
            : r,
      o;
    if (typeof Reflect == 'object' && typeof Reflect.decorate == 'function')
      a = Reflect.decorate(e, t, n, r);
    else
      for (var s = e.length - 1; s >= 0; s--)
        (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
    return (i > 3 && a && Object.defineProperty(t, n, a), a);
  },
  mt = 2,
  z = class extends k {
    constructor() {
      (super(...arguments),
        (this.busy = !1),
        (this.version = L.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = F()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = F()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new ft(this, st)),
        (this.#u = {
          handleEvent: () => {
            this.#i = !0;
          },
          passive: !0,
        }),
        (this.#f = () => {
          (this.scrollToEnd(), this.#d.focus({ preventScroll: !0 }));
        }),
        (this.#p = () => {
          let e = this.#d;
          this.isAtEnd && e.scrollTop >= this.#t - mt
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= mt),
              this.isAtEnd && (this.#t = e.scrollTop));
        }),
        (this.#m = () => {
          let e = !this.#r;
          this.#r = !0;
          for (let t of this.children)
            this.#o.has(t) || (this.#o.add(t), e || this.#e.add(t));
          this.busy || this.#g();
        }),
        (this.#h = () => {
          ((this.#i = !1), this.isAtEnd && this.#v());
        }));
    }
    connectedCallback() {
      (super.connectedCallback(),
        this.hasUpdated && ((this.#t = 0), this.#_()));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this.#c.disconnect());
    }
    firstUpdated() {
      this.#_();
    }
    render() {
      let e = this.latestLabel ?? this.#l.value.messageLogLatest;
      return S`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${M(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${I(this.#a)}
        @scroll=${this.#p}
        @touchcancel=${this.#h}
        @touchend=${this.#h}
        @touchstart=${this.#u}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${I(this.#s)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#m}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.isAtEnd
          ? w
          : S`<button
              aria-label=${e}
              part="button"
              type="button"
              @click=${this.#f}
            >
              <!-- The button that scrolls to the newest message. It's there only while the log isn't at the end. -->
              <slot name="latest-icon">
                <!--
                  An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
                  @type {Element}
                -->
                ${e}
              </slot>
            </button>`
      }`;
    }
    scrollToEnd() {
      ((this.isAtEnd = !0), this.hasUpdated && this.#v());
    }
    updated(e) {
      (e.has('isAtEnd') &&
        (this.isAtEnd
          ? this.#n.states.add('at-end')
          : this.#n.states.delete('at-end')),
        e.has('busy') && !this.busy && this.#g());
    }
    static finalizeStyles(e) {
      return super.finalizeStyles([pt, e ?? []]);
    }
    #e;
    #t;
    #n;
    #r;
    #i;
    #a;
    #o;
    #s;
    #c;
    #l;
    #u;
    get #d() {
      return this.#a.value;
    }
    #f;
    #p;
    #m;
    #h;
    #g() {
      let e = [...this.#e]
        .filter((e) => e.parentElement === this)
        .map((e) => e.textContent.replaceAll(/\s+/g, ' ').trim())
        .join(' ');
      (this.#e.clear(),
        rt() &&
          nt(e, {
            notifier: document,
            source: this,
          }));
    }
    #_() {
      (this.#c.observe(this.#d), this.#c.observe(this.#s.value));
    }
    #v() {
      let e = this.#d;
      (e.scrollTo({
        behavior: 'instant',
        top: e.scrollHeight,
      }),
        (this.#t = e.scrollTop));
    }
  };
(R(
  [
    A({
      reflect: !0,
      type: Boolean,
    }),
  ],
  z.prototype,
  'busy',
  void 0,
),
  R([A({ reflect: !0 }), ot], z.prototype, 'label', void 0),
  R(
    [
      A({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    z.prototype,
    'latestLabel',
    void 0,
  ),
  R([A({ reflect: !0 })], z.prototype, 'version', void 0),
  R([j()], z.prototype, 'isAtEnd', void 0));
// dist/library/custom-element.js
var B = Symbol.for('slab-elements/version');
function ht(e) {
  return (t) => {
    let n = globalThis.customElements.get(e);
    if (!n) {
      (Object.defineProperty(t, B, { value: L.version }),
        globalThis.customElements.define(e, t));
      return;
    }
    if (n[B] === L.version) return;
    let r = n[B] ? `Slab ${n[B]}` : 'something other than Slab';
    throw Error(
      `"${e}" is already registered by ${r}, so Slab ${L.version} can't register it. Make sure only one version of Slab is on the page.`,
    );
  };
}
// dist/message-log.js
ht('slab-message-log')(z);
// src/library/announce.ts
var gt = Symbol.for('slab.announcer'),
  _t = 7e3,
  vt = 100;
function yt(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('dialog');
    if (e?.matches(':modal')) return e;
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return null;
}
function bt(e) {
  let t = document.createElement('div');
  return (
    (t.dataset.slabAnnouncer = e),
    t.setAttribute('aria-live', e),
    t.setAttribute('aria-relevant', 'additions'),
    (t.style.cssText =
      'block-size: 1px; border-width: 0; clip: rect(0, 0, 0, 0); inline-size: 1px; margin: -1px; overflow: hidden; padding: 0; position: absolute; white-space: nowrap'),
    t
  );
}
function xt(e) {
  let t = e[gt];
  if (t?.polite.isConnected)
    return {
      isNew: !1,
      regions: t,
    };
  let n = {
    assertive: bt('assertive'),
    polite: bt('polite'),
  };
  return (
    e.append(n.polite, n.assertive),
    (e[gt] = n),
    {
      isNew: !0,
      regions: n,
    }
  );
}
function V(e, { notifier: t, politeness: n = 'polite', source: r } = {}) {
  if (e.trim() === '') return;
  let i = t ?? r ?? document;
  if (i.ariaNotify) {
    i.ariaNotify(e, { priority: n === 'assertive' ? 'high' : 'normal' });
    return;
  }
  let { isNew: a, regions: o } = xt(yt(r) ?? document.body),
    s = o[n],
    c = document.createElement('div');
  ((c.textContent = e),
    setTimeout(
      () => {
        (s.append(c),
          setTimeout(() => {
            c.remove();
          }, _t));
      },
      a ? vt : 0,
    ));
}
// src/library/is-webkit.ts
function H() {
  let { userAgent: e } = navigator;
  return e.includes('AppleWebKit') && !e.includes('Chrome/');
}
// src/library/required.ts
var St =
    'location' in globalThis &&
    ['localhost', '127.0.0.1'].some((e) =>
      globalThis.location.host.includes(e),
    ),
  Ct = class {
    hostUpdate() {
      if ((this.#e[this.#t] === void 0 || this.#e[this.#t] === null) && St)
        throw TypeError(
          `Expected ${this.#n} to have a \`${this.#t}\` property.`,
        );
    }
    constructor(e, t, n) {
      (e.addController(this), (this.#e = e), (this.#t = t), (this.#n = n));
    }
    #e;
    #t;
    #n;
  };
function U(e, t) {
  Object.prototype.isPrototypeOf.call(m, e.constructor) &&
    e.constructor.addInitializer((n) => {
      new Ct(n, t, e.constructor.name);
    });
}
// src/library/version.ts
var W = {
    version: {
      name: 'slab-elements',
      version: '1.5.0',
      description:
        'Headless Web Components: keyboard, focus, ARIA, and forms on native elements, with the design left to you',
      author: 'Tony Ward',
      license: 'Apache-2.0',
      type: 'module',
      repository: {
        type: 'git',
        url: 'https://github.com/ynotdraw/slab-elements.git',
      },
      homepage: 'https://slab-elements.dev',
      bugs: { url: 'https://github.com/ynotdraw/slab-elements/issues' },
      publishConfig: { provenance: !0 },
      keywords: [
        'web-components',
        'custom-elements',
        'headless',
        'unstyled',
        'accessibility',
        'a11y',
        'aria',
        'form-associated',
        'components',
        'ui-components',
        'design-system',
        'lit',
      ],
      files: [
        'NOTICE',
        'dist',
        'skills',
        '!dist/*.*.test.*.d.ts',
        '!dist/*.*.test.*.js',
        '!dist/*.stories.d.ts',
        '!dist/*.stories.js',
        '!dist/*.test.*.d.ts',
        '!dist/*.test.*.js',
        '!dist/build',
        '!dist/cem-analyzer-plugins',
        '!dist/eslint',
        '!dist/library/*.test.d.ts',
        '!dist/library/*.test.js',
        '!dist/playwright',
        '!dist/node',
        '!dist/storybook',
        '!dist/styled',
        '!dist/stylelint',
        '!dist/ts-morph',
      ],
      sideEffects:
        /* @__PURE__ */ './dist/accordion.js,./dist/alert-dialog.js,./dist/alert.js,./dist/angle-slider.js,./dist/autocomplete.js,./dist/breadcrumb.js,./dist/button-group.js,./dist/calendar.js,./dist/carousel.js,./dist/checkbox-group.js,./dist/checkbox.js,./dist/color-area.js,./dist/color-picker.js,./dist/color-slider.js,./dist/color-swatch-picker.js,./dist/color-wheel.js,./dist/combobox.js,./dist/command-palette.js,./dist/context-menu.js,./dist/copy-button.js,./dist/data-grid.js,./dist/date-field.js,./dist/date-picker.js,./dist/date-range-field.js,./dist/date-range-picker.js,./dist/date-time-field.js,./dist/date-time-picker.js,./dist/dialog.js,./dist/disclosure.js,./dist/draggable.js,./dist/drawer.js,./dist/drop-zone.js,./dist/editable.js,./dist/feed.js,./dist/field.js,./dist/file-drop.js,./dist/floating-panel.js,./dist/form.js,./dist/format-bytes.js,./dist/format-date.js,./dist/format-number.js,./dist/grid-list.item.js,./dist/grid-list.js,./dist/highlight.js,./dist/hover-card.js,./dist/image-compare.js,./dist/image-crop.js,./dist/listbox.js,./dist/marquee.js,./dist/menu.group.js,./dist/menu.item.js,./dist/menu.js,./dist/menubar.js,./dist/message-log.js,./dist/meter.js,./dist/navigation-menu.item.js,./dist/navigation-menu.js,./dist/navigation-tree.item.js,./dist/navigation-tree.js,./dist/number.js,./dist/option-group.js,./dist/option.js,./dist/pagination.js,./dist/password-field.js,./dist/pin-input.js,./dist/popover.js,./dist/progress.js,./dist/qr-code.js,./dist/radio-group.js,./dist/radio-group.radio.js,./dist/range-slider.js,./dist/rating.js,./dist/relative-time.js,./dist/scroll-area.js,./dist/search-field.js,./dist/select.js,./dist/signature-pad.js,./dist/slider.js,./dist/sortable-list.item.js,./dist/sortable-list.js,./dist/splitter.js,./dist/steps.js,./dist/steps.step.js,./dist/switch.js,./dist/table-of-contents.js,./dist/table.body.js,./dist/table.cell.js,./dist/table.column-header.js,./dist/table.foot.js,./dist/table.head.js,./dist/table.js,./dist/table.row.js,./dist/tabs.js,./dist/tabs.panel.js,./dist/tabs.tab.js,./dist/tags-input.js,./dist/text-field.js,./dist/textarea.js,./dist/time-field.js,./dist/timer.js,./dist/toast.js,./dist/toggle-button.js,./dist/toggle-group.button.js,./dist/toggle-group.js,./dist/token-field.js,./dist/toolbar.js,./dist/tooltip.js,./dist/tour.js,./dist/tour.step.js,./dist/tree.item.js,./dist/tree.js'.split(
          ',',
        ),
      exports: {
        './*.js': {
          types: './dist/*.d.ts',
          import: './dist/*.js',
        },
        './custom-elements.json': './dist/custom-elements.json',
        './vscode.css-custom-data.json': './dist/vscode.css-custom-data.json',
        './vscode.html-custom-data.json': './dist/vscode.html-custom-data.json',
        './web-types.json': './dist/web-types.json',
        './package.json': './package.json',
        './library/*': null,
        './*.styles.js': null,
      },
      scripts: {
        start: 'per-env',
        'start:development':
          'npm-run-all --parallel --print-name start:development:*',
        'start:development:cem-analyze':
          "chokidar ./custom-elements.config.js './src/*.ts' './src/cem-analyzer-plugins/**' --ignore '**/*stories*' --ignore '**/*test*' --initial --silent --command 'tsc --noCheck --outDir ./dist && NODE_OPTIONS=--no-warnings=ExperimentalWarning cem analyze --config ./custom-elements.config.js --quiet'",
        'start:development:cem-analyze:comment':
          'JSON module imports produce a warning. Remove NODE_OPTIONS when JSON module imports are no longer experimental.',
        'start:development:editor-data':
          "chokidar ./custom-elements.json './site/src/content/components/*.md' './src/*.ts' ./src/build/components.ts ./src/build/editor-data.ts --ignore '**/*stories*' --ignore '**/*test*' --initial --silent --command 'tsx ./src/build/editor-data.ts'",
        'start:development:skill':
          "chokidar ./custom-elements.json './site/src/content/components/*.md' './src/*.ts' ./src/build/components.ts ./src/build/skill.ts --ignore '**/*stories*' --ignore '**/*test*' --initial --silent --command 'tsx ./src/build/skill.ts'",
        'start:development:side-effects':
          "chokidar ./custom-elements.json ./src/build/components.ts ./src/build/side-effects.ts --initial --silent --command 'tsx ./src/build/side-effects.ts'",
        'start:development:storybook':
          'storybook dev --config-dir .storybook --no-open --no-version-updates --port ${SLAB_STORYBOOK_PORT:-6006}',
        'start:development:ts-morph':
          "chokidar ./custom-elements.json './src/ts-morph/**' --initial --silent --command 'tsx ./src/ts-morph/run.ts'",
        'start:development:ts-morph:comment:tsx':
          'Remove `tsx` once Node.js type stripping is available.',
        'start:production':
          'rimraf ./dist && pnpm start:production:cem-analyze && pnpm start:production:ts-morph && pnpm start:production:skill && pnpm start:production:side-effects && pnpm start:production:editor-data && npm-run-all --aggregate-output --print-label --parallel start:production:typescript start:production:storybook',
        'start:production:cem-analyze':
          'tsc --noCheck --outDir ./dist && NODE_OPTIONS=--no-warnings=ExperimentalWarning cem analyze --config ./custom-elements.config.js --quiet && git diff --quiet ./custom-elements.json || { echo ERROR: Uncommitted elements manifest changes. Run this command locally and commit the changes.; exit 1; }',
        'start:production:editor-data': 'tsx ./src/build/editor-data.ts',
        'start:production:editor-data:comment':
          "VS Code's custom data and JetBrains' web-types, for autocomplete and hover docs on Slab's tags, attributes, parts and states in plain HTML and CSS. Built into ./dist from the elements manifest, the JSDoc and the docs site's component pages.",
        'start:production:skill':
          'tsx ./src/build/skill.ts && test -z "$(git status --porcelain -- ./skills)" || { echo ERROR: Uncommitted agent skill changes. Run this command locally and commit the changes.; exit 1; }',
        'start:production:skill:comment':
          "The agent skill's references and component index, from the elements manifest, the JSDoc and the docs site's component pages. Committed, so `npx skills add` can install it from GitHub too.",
        'start:production:side-effects':
          'tsx ./src/build/side-effects.ts && git diff --quiet ./package.json || { echo ERROR: Uncommitted sideEffects changes in package.json. Run this command locally and commit the changes.; exit 1; }',
        'start:production:side-effects:comment':
          '`sideEffects` names each module that registers a tag, from the elements manifest, and leaves out the class modules so bundlers can drop an unused class.',
        'start:production:storybook':
          'storybook build --config-dir .storybook --disable-telemetry --output-dir ./dist/storybook',
        'start:production:ts-morph':
          'tsx ./src/ts-morph/run.ts && git diff --quiet -- || { echo ERROR: Uncommitted code modifications. Run this command locally and commit the changes.; exit 1; }',
        'start:production:typescript':
          'tsc --noCheck --outDir ./dist && tsx ./src/build/inline-version.ts',
        format: 'per-env',
        'format:development':
          "chokidar '**/*' --ignore 'dist/**' --ignore '.changeset/**' --ignore '.git/**' --ignore 'node_modules/**' --ignore 'pnpm-lock.yaml' --initial --silent --comand 'prettier --write --ignore-unknown {path} && stylelint {path}'",
        'format:production': 'prettier . --debug-check',
        lint: 'per-env',
        'lint:development':
          'npm-run-all --parallel --print-name lint:development:*',
        'lint:development:eslint':
          "chokidar ./eslint-config.js ./src/eslint/** ./src/*.ts --initial --silent --command 'tsc --noCheck --outDir ./dist && eslint {path} --fix'",
        'lint:development:lit-analyzer': 'lit-analyzer **/*.ts',
        'lint:development:stylelint':
          "chokidar ./.stylelintrc.js ./src/stylelint/** ./src/*.styles.ts --initial --silent --command 'tsc --noCheck --outDir ./dist && stylelint {path} --custom-syntax postcss-lit --fix'",
        'lint:production':
          'tsc --noCheck --outDir ./dist && npm-run-all --aggregate-output --print-label --parallel lint:production:*',
        'lint:production:eslint': 'eslint .',
        'lint:production:eslint:comment':
          "ESLint and Stylelint load the repository's own rules from ./dist, so `lint:production` builds it once before they run. When each built it as they ran in parallel, one could read a rule while the other was rewriting it.",
        'lint:production:lit-analyzer': 'lit-analyzer **/*.ts',
        'lint:production:og': 'pnpm --filter slab-site og:check',
        'lint:production:og:comment':
          "The docs site's link preview cards, drawn by hand and committed, so a new or changed page can't ship without its card.",
        'lint:production:stylelint':
          "stylelint '**/*.styles.ts' --custom-syntax postcss-lit --no-color",
        test: 'per-env',
        'test:development': 'pnpm test:development:playwright',
        'test:development:playwright':
          'npm-run-all --parallel test:development:playwright:coverage test:development:playwright:ui',
        'test:development:playwright:coverage':
          'http-server ./dist/playwright/coverage-report --port 6008 --silent',
        'test:development:playwright:ui':
          'playwright test --config ./src/playwright/playwright.config.ts --ui-port 6007 --update-snapshots --update-source-method=overwrite',
        'test:development:playwright:update':
          'PLAYWRIGHT_SKIP_COVERAGE=true playwright test --config ./src/playwright/playwright.config.ts --quiet --grep @accessibility --update-snapshots --update-source-method=overwrite --workers 100%',
        'test:development:playwright:vite':
          'vite --config ./src/playwright/vite.config.ts --port ${SLAB_VITE_PORT:-6009}',
        'test:production':
          'npm-run-all --aggregate-output --print-label --parallel test:production:*',
        'test:production:playwright':
          "playwright test --config ./src/playwright/playwright.config.ts --grep '@accessibility|@eslint|@events|@forms|@keyboard|@miscellaneous|@mouse|@stylelint'",
        typecheck: 'per-env',
        'typecheck:development': 'tsc --erasableSyntaxOnly --outDir ./dist -w',
        'typecheck:production': 'tsc --erasableSyntaxOnly --outDir ./dist',
        prepare:
          'is-ci || (husky && pnpm exec playwright install --no-shell --with-deps chromium firefox webkit)',
        'prepare:comment':
          "Git hooks and Playwright's browsers, for working on Slab. In `prepare` rather than `postinstall`, since a published package's `postinstall` runs on every install of it, and `prepare` only runs here.",
        release: 'changeset publish',
      },
      peerDependencies: {
        '@playwright/test': '>=1.51.0',
        lit: '^3.2.1',
      },
      peerDependenciesMeta: { '@playwright/test': { optional: !0 } },
      devDependencies: {
        '@axe-core/playwright': '^4.13.0',
        '@changesets/changelog-github': '^2.0.0',
        '@changesets/cli': '^3.0.3',
        '@custom-elements-manifest/analyzer': '^0.11.0',
        '@eslint/eslintrc': '^3.3.7',
        '@eslint/js': '^10.0.1',
        '@html-eslint/eslint-plugin': '^0.69.0',
        '@jridgewell/trace-mapping': '^0.3.31',
        '@playwright/test': '1.64.1',
        '@storybook/addon-docs': '^11.0.3',
        '@storybook/web-components': '^11.0.3',
        '@storybook/web-components-vite': '^11.0.3',
        '@stylistic/eslint-plugin': '^6.0.1',
        '@types/convert-source-map': '^2.0.3',
        '@types/eslint': '^9.6.1',
        '@types/istanbul-lib-coverage': '^2.0.6',
        '@types/istanbul-lib-report': '^3.0.3',
        '@types/istanbul-reports': '^3.0.4',
        '@types/serialize-javascript': '^5.0.4',
        '@typescript-eslint/types': '^8.70.0',
        '@typescript-eslint/utils': '^8.70.0',
        'chokidar-cli': '^3.0.0',
        'comment-parser': '^1.4.8',
        'convert-source-map': '^2.0.0',
        'custom-elements-manifest': '^2.1.0',
        eslint: '^10.14.0',
        'eslint-config-prettier': '^10.1.8',
        'eslint-plugin-import': '^2.32.0',
        'eslint-plugin-lit': '^2.3.1',
        'eslint-plugin-lit-a11y': '^5.1.3',
        'eslint-plugin-playwright': '^2.11.0',
        'eslint-plugin-sort-class-members': '^1.22.1',
        'eslint-plugin-unicorn': '^80.0.0',
        globals: '^17.14.0',
        globby: '^16.2.4',
        'http-server': '^14.1.1',
        husky: '^9.1.7',
        'is-ci': '^4.1.0',
        'istanbul-lib-coverage': '^3.2.2',
        'istanbul-lib-report': '^3.0.1',
        'istanbul-reports': '^3.2.0',
        'lint-staged': '^17.6.0',
        lit: '^3.3.3',
        'lit-analyzer': '^2.0.3',
        matcher: '^7.0.0',
        'node-html-parser': '^9.0.7',
        'npm-run-all2': '^9.0.4',
        'per-env': '^1.0.2',
        playwright: '1.64.1',
        postcss: '^8.5.28',
        'postcss-lit': '^1.4.1',
        'postcss-selector-parser': '^7.1.6',
        prettier: '^3.9.6',
        react: '^19.2.8',
        'react-dom': '^19.2.8',
        rimraf: '^6.1.3',
        'serialize-javascript': '^7.1.4',
        storybook: '^11.0.3',
        stylelint: '^18.0.0',
        'stylelint-config-standard': '^41.0.0',
        'stylelint-order': '^9.0.0',
        'stylelint-prettier': '^5.0.3',
        'stylelint-use-logical': '^3.0.0',
        'stylelint-use-nesting': '^7.0.0',
        'ts-lit-plugin': '^2.0.2',
        'ts-morph': '^28.0.0',
        tsx: '^4.23.13',
        typescript: 'catalog:',
        'typescript-eslint': '^8.70.0',
        'v8-to-istanbul': '^9.3.0',
        vite: '^8.3.8',
        yaml: '^2.9.1',
      },
      devEngines: {
        runtime: {
          name: 'node',
          version: '^22.22.2 || >=24.15.0',
          onFail: 'error',
        },
      },
      packageManager:
        'pnpm@12.3.4+sha512.961aa41fb077da3a04a441d9f8e15ebc0c96da8ef710b2eb67bf9ee7cb0610eabd48f1fd85f51cffe73846785fa0f87c56a3a872a1d893f8446741b5cce45457',
      customElements: './dist/custom-elements.json',
      'web-types': './dist/web-types.json',
    }.version,
  },
  G = { messageLogLatest: 'Jump to latest' },
  wt = Symbol.for('slab.strings');
function Tt() {
  let e = globalThis;
  return ((e[wt] ??= /* @__PURE__ */ new Map()), e[wt]);
}
function Et(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('[lang]:not([lang=""])')?.getAttribute('lang');
    if (e) return e.toLowerCase();
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return '';
}
function Dt(e, t) {
  let n = Et(e),
    [r] = n.split('-', 1);
  return {
    ...t,
    ...Tt().get(String(r)),
    ...Tt().get(n),
  };
}
var K = class {
    get value() {
      return Dt(this.#t, this.#e);
    }
    hostConnected() {
      globalThis.addEventListener('slab-strings-change', this.#n);
    }
    hostDisconnected() {
      globalThis.removeEventListener('slab-strings-change', this.#n);
    }
    constructor(e, t) {
      ((this.#t = e), (this.#e = t), e.addController(this));
    }
    #e;
    #t;
    #n = () => {
      this.#t.requestUpdate();
    };
  },
  q = o`
  /*
    Functional, not visual. The log takes what height the host has, and
    scrolls within it, with the button after it.
  */
  :host {
    display: flex;
    flex-direction: column;
  }

  [part~='log'] {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow-y: auto;
  }
`;
// \0@oxc-project+runtime@0.160.0/helpers/esm/decorate.js
function J(e, t, n, r) {
  var i = arguments.length,
    a =
      i < 3 ? t : r === null ? (r = Object.getOwnPropertyDescriptor(t, n)) : r,
    o;
  if (typeof Reflect == 'object' && typeof Reflect.decorate == 'function')
    a = Reflect.decorate(e, t, n, r);
  else
    for (var s = e.length - 1; s >= 0; s--)
      (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
  return (i > 3 && a && Object.defineProperty(t, n, a), a);
}
// .probe/H.ts
var Ot = 2,
  Y = class extends k {
    constructor(...e) {
      (super(...e),
        (this.busy = !1),
        (this.version = W.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = F()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = F()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new K(this, G)),
        (this.#u = {
          handleEvent: () => {
            this.#i = !0;
          },
          passive: !0,
        }),
        (this.#f = () => {
          (this.scrollToEnd(), this.#d.focus({ preventScroll: !0 }));
        }),
        (this.#p = () => {
          let e = this.#d;
          this.isAtEnd && e.scrollTop >= this.#t - Ot
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= Ot),
              this.isAtEnd && (this.#t = e.scrollTop));
        }),
        (this.#m = () => {
          let e = !this.#r;
          this.#r = !0;
          for (let t of this.children)
            this.#o.has(t) || (this.#o.add(t), e || this.#e.add(t));
          this.busy || this.#g();
        }),
        (this.#h = () => {
          ((this.#i = !1), this.isAtEnd && this.#v());
        }));
    }
    connectedCallback() {
      (super.connectedCallback(),
        this.hasUpdated && ((this.#t = 0), this.#_()));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this.#c.disconnect());
    }
    firstUpdated() {
      this.#_();
    }
    render() {
      let e = this.latestLabel ?? this.#l.value.messageLogLatest;
      return S`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${M(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${I(this.#a)}
        @scroll=${this.#p}
        @touchcancel=${this.#h}
        @touchend=${this.#h}
        @touchstart=${this.#u}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${I(this.#s)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#m}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      <button
        aria-label=${e}
        part="button"
        type="button"
        ?hidden=${this.isAtEnd}
        @click=${this.#f}
      >
        <slot name="latest-icon">${e}</slot>
      </button>`;
    }
    scrollToEnd() {
      ((this.isAtEnd = !0), this.hasUpdated && this.#v());
    }
    updated(e) {
      (e.has('isAtEnd') &&
        (this.isAtEnd
          ? this.#n.states.add('at-end')
          : this.#n.states.delete('at-end')),
        e.has('busy') && !this.busy && this.#g());
    }
    static finalizeStyles(e) {
      return super.finalizeStyles([q, e ?? []]);
    }
    #e;
    #t;
    #n;
    #r;
    #i;
    #a;
    #o;
    #s;
    #c;
    #l;
    #u;
    get #d() {
      return this.#a.value;
    }
    #f;
    #p;
    #m;
    #h;
    #g() {
      let e = [...this.#e]
        .filter((e) => e.parentElement === this)
        .map((e) => e.textContent.replaceAll(/\s+/g, ' ').trim())
        .join(' ');
      (this.#e.clear(),
        H() &&
          V(e, {
            notifier: document,
            source: this,
          }));
    }
    #_() {
      (this.#c.observe(this.#d), this.#c.observe(this.#s.value));
    }
    #v() {
      let e = this.#d;
      (e.scrollTo({
        behavior: 'instant',
        top: e.scrollHeight,
      }),
        (this.#t = e.scrollTop));
    }
  };
(J(
  [
    A({
      reflect: !0,
      type: Boolean,
    }),
  ],
  Y.prototype,
  'busy',
  void 0,
),
  J([A({ reflect: !0 }), U], Y.prototype, 'label', void 0),
  J(
    [
      A({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    Y.prototype,
    'latestLabel',
    void 0,
  ),
  J([A({ reflect: !0 })], Y.prototype, 'version', void 0),
  J([j()], Y.prototype, 'isAtEnd', void 0));
// .probe/I.ts
var kt = 2,
  X = class extends k {
    constructor(...e) {
      (super(...e),
        (this.busy = !1),
        (this.version = W.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = F()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = F()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new K(this, G)),
        (this.#u = {
          handleEvent: () => {
            this.#i = !0;
          },
          passive: !0,
        }),
        (this.#f = () => {
          (this.scrollToEnd(), this.#d.focus({ preventScroll: !0 }));
        }),
        (this.#p = () => {
          let e = this.#d;
          this.isAtEnd && e.scrollTop >= this.#t - kt
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= kt),
              this.isAtEnd && (this.#t = e.scrollTop));
        }),
        (this.#m = () => {
          let e = !this.#r;
          this.#r = !0;
          for (let t of this.children)
            this.#o.has(t) || (this.#o.add(t), e || this.#e.add(t));
          this.busy || this.#g();
        }),
        (this.#h = () => {
          ((this.#i = !1), this.isAtEnd && this.#v());
        }));
    }
    connectedCallback() {
      (super.connectedCallback(),
        this.hasUpdated && ((this.#t = 0), this.#_()));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this.#c.disconnect());
    }
    firstUpdated() {
      this.#_();
    }
    render() {
      let e = this.latestLabel ?? this.#l.value.messageLogLatest;
      return S`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${M(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${I(this.#a)}
        @scroll=${this.#p}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${I(this.#s)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#m}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.isAtEnd
          ? w
          : S`<button
              aria-label=${e}
              part="button"
              type="button"
              @click=${this.#f}
            >
              <!-- The button that scrolls to the newest message. It's there only while the log isn't at the end. -->
              <slot name="latest-icon">
                <!--
                  An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
                  @type {Element}
                -->
                ${e}
              </slot>
            </button>`
      }`;
    }
    scrollToEnd() {
      ((this.isAtEnd = !0), this.hasUpdated && this.#v());
    }
    updated(e) {
      (e.has('isAtEnd') &&
        (this.isAtEnd
          ? this.#n.states.add('at-end')
          : this.#n.states.delete('at-end')),
        e.has('busy') && !this.busy && this.#g());
    }
    static finalizeStyles(e) {
      return super.finalizeStyles([q, e ?? []]);
    }
    #e;
    #t;
    #n;
    #r;
    #i;
    #a;
    #o;
    #s;
    #c;
    #l;
    #u;
    get #d() {
      return this.#a.value;
    }
    #f;
    #p;
    #m;
    #h;
    #g() {
      let e = [...this.#e]
        .filter((e) => e.parentElement === this)
        .map((e) => e.textContent.replaceAll(/\s+/g, ' ').trim())
        .join(' ');
      (this.#e.clear(),
        H() &&
          V(e, {
            notifier: document,
            source: this,
          }));
    }
    #_() {
      (this.#c.observe(this.#d), this.#c.observe(this.#s.value));
    }
    #v() {
      let e = this.#d;
      (e.scrollTo({
        behavior: 'instant',
        top: e.scrollHeight,
      }),
        (this.#t = e.scrollTop));
    }
  };
(J(
  [
    A({
      reflect: !0,
      type: Boolean,
    }),
  ],
  X.prototype,
  'busy',
  void 0,
),
  J([A({ reflect: !0 }), U], X.prototype, 'label', void 0),
  J(
    [
      A({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    X.prototype,
    'latestLabel',
    void 0,
  ),
  J([A({ reflect: !0 })], X.prototype, 'version', void 0),
  J([j()], X.prototype, 'isAtEnd', void 0));
// .probe/J.ts
var At = 2,
  Z = class extends k {
    constructor(...e) {
      (super(...e),
        (this.busy = !1),
        (this.version = W.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = F()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = F()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new K(this, G)),
        (this.#u = {
          handleEvent: () => {
            this.#i = !0;
          },
          passive: !0,
        }),
        (this.#f = () => {
          (this.scrollToEnd(), this.#d.focus({ preventScroll: !0 }));
        }),
        (this.#p = () => {
          let e = this.#d;
          this.isAtEnd && e.scrollTop >= this.#t - At
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= At),
              this.isAtEnd && (this.#t = e.scrollTop));
        }),
        (this.#m = () => {
          let e = !this.#r;
          this.#r = !0;
          for (let t of this.children)
            this.#o.has(t) || (this.#o.add(t), e || this.#e.add(t));
          this.busy || this.#g();
        }),
        (this.#h = () => {
          ((this.#i = !1), this.isAtEnd && this.#v());
        }));
    }
    connectedCallback() {
      (super.connectedCallback(),
        this.hasUpdated && ((this.#t = 0), this.#_()));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this.#c.disconnect());
    }
    firstUpdated() {
      this.#_();
    }
    render() {
      let e = this.latestLabel ?? this.#l.value.messageLogLatest;
      return S`<div
        part="log"
        ${I(this.#a)}
        @scroll=${this.#p}
        @touchcancel=${this.#h}
        @touchend=${this.#h}
        @touchstart=${this.#u}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${I(this.#s)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#m}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.isAtEnd
          ? w
          : S`<button
              aria-label=${e}
              part="button"
              type="button"
              @click=${this.#f}
            >
              <!-- The button that scrolls to the newest message. It's there only while the log isn't at the end. -->
              <slot name="latest-icon">
                <!--
                  An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
                  @type {Element}
                -->
                ${e}
              </slot>
            </button>`
      }`;
    }
    scrollToEnd() {
      ((this.isAtEnd = !0), this.hasUpdated && this.#v());
    }
    updated(e) {
      (e.has('isAtEnd') &&
        (this.isAtEnd
          ? this.#n.states.add('at-end')
          : this.#n.states.delete('at-end')),
        e.has('busy') && !this.busy && this.#g());
    }
    static finalizeStyles(e) {
      return super.finalizeStyles([q, e ?? []]);
    }
    #e;
    #t;
    #n;
    #r;
    #i;
    #a;
    #o;
    #s;
    #c;
    #l;
    #u;
    get #d() {
      return this.#a.value;
    }
    #f;
    #p;
    #m;
    #h;
    #g() {
      let e = [...this.#e]
        .filter((e) => e.parentElement === this)
        .map((e) => e.textContent.replaceAll(/\s+/g, ' ').trim())
        .join(' ');
      (this.#e.clear(),
        H() &&
          V(e, {
            notifier: document,
            source: this,
          }));
    }
    #_() {
      (this.#c.observe(this.#d), this.#c.observe(this.#s.value));
    }
    #v() {
      let e = this.#d;
      (e.scrollTo({
        behavior: 'instant',
        top: e.scrollHeight,
      }),
        (this.#t = e.scrollTop));
    }
  };
(J(
  [
    A({
      reflect: !0,
      type: Boolean,
    }),
  ],
  Z.prototype,
  'busy',
  void 0,
),
  J([A({ reflect: !0 }), U], Z.prototype, 'label', void 0),
  J(
    [
      A({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    Z.prototype,
    'latestLabel',
    void 0,
  ),
  J([A({ reflect: !0 })], Z.prototype, 'version', void 0),
  J([j()], Z.prototype, 'isAtEnd', void 0));
// .probe/K.ts
var jt = 2,
  Q = class extends k {
    constructor(...e) {
      (super(...e),
        (this.busy = !1),
        (this.version = W.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = F()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = F()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new K(this, G)),
        (this.#u = {
          handleEvent: () => {
            this.#i = !0;
          },
          passive: !0,
        }),
        (this.#f = () => {
          (this.scrollToEnd(), this.#d.focus({ preventScroll: !0 }));
        }),
        (this.#p = () => {
          let e = this.#d;
          this.isAtEnd && e.scrollTop >= this.#t - jt
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= jt),
              this.isAtEnd && (this.#t = e.scrollTop));
        }),
        (this.#m = () => {
          let e = !this.#r;
          this.#r = !0;
          for (let t of this.children)
            this.#o.has(t) || (this.#o.add(t), e || this.#e.add(t));
          this.busy || this.#g();
        }),
        (this.#h = () => {
          ((this.#i = !1), this.isAtEnd && this.#v());
        }));
    }
    connectedCallback() {
      (super.connectedCallback(),
        this.hasUpdated && ((this.#t = 0), this.#_()));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this.#c.disconnect());
    }
    firstUpdated() {
      this.#_();
    }
    render() {
      let e = this.latestLabel ?? this.#l.value.messageLogLatest;
      return S`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${M(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${I(this.#a)}
        @scroll=${this.#p}
        @touchcancel=${this.#h}
        @touchend=${this.#h}
        @touchstart=${this.#u}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${I(this.#s)}>
          <!-- The messages, inside the log -->
          <slot @slotchange=${this.#m}>
            <!--
              The messages, oldest first
              @type {Element}
            -->
          </slot>
        </div>
      </div>

      ${
        this.isAtEnd
          ? w
          : S`<button
              aria-label=${e}
              part="button"
              type="button"
              @click=${this.#f}
            >
              <!-- The button that scrolls to the newest message. It's there only while the log isn't at the end. -->
              <slot name="latest-icon">
                <!--
                  An icon to show in the button that scrolls to the newest message, in place of its text, such as an SVG. The button is still named by its latest-label.
                  @type {Element}
                -->
                ${e}
              </slot>
            </button>`
      }`;
    }
    scrollToEnd() {
      ((this.isAtEnd = !0), this.hasUpdated && this.#v());
    }
    updated(e) {
      (e.has('isAtEnd') &&
        (this.isAtEnd
          ? this.#n.states.add('at-end')
          : this.#n.states.delete('at-end')),
        e.has('busy') && !this.busy && this.#g());
    }
    static finalizeStyles(e) {
      return super.finalizeStyles([q, e ?? []]);
    }
    #e;
    #t;
    #n;
    #r;
    #i;
    #a;
    #o;
    #s;
    #c;
    #l;
    #u;
    get #d() {
      return this.#a.value;
    }
    #f;
    #p;
    #m;
    #h;
    #g() {
      let e = [...this.#e]
        .filter((e) => e.parentElement === this)
        .map((e) => e.textContent.replaceAll(/\s+/g, ' ').trim())
        .join(' ');
      (this.#e.clear(),
        H() &&
          V(e, {
            notifier: document,
            source: this,
          }));
    }
    #_() {
      (this.#c.observe(this.#d), this.#c.observe(this.#s.value));
    }
    #v() {
      let e = this.#d;
      (e.scrollTo({
        behavior: 'instant',
        top: e.scrollHeight,
      }),
        (this.#t = e.scrollTop));
    }
  };
(J(
  [
    A({
      reflect: !0,
      type: Boolean,
    }),
  ],
  Q.prototype,
  'busy',
  void 0,
),
  J([A({ reflect: !0 }), U], Q.prototype, 'label', void 0),
  J(
    [
      A({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    Q.prototype,
    'latestLabel',
    void 0,
  ),
  J([A({ reflect: !0 })], Q.prototype, 'version', void 0));
// dist/styled/message-log.styles.js
var Mt = o`
  :host {
    background-color: var(--paper);
    border: var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-family: var(--font-body);
    position: relative;
  }

  [part~='log'] {
    border-radius: var(--radius);
    padding: 1rem;

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: -3px;
    }
  }

  [part~='messages'] {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  ::slotted(*) {
    align-self: flex-start;
    background-color: var(--chalk);
    border-radius: 1rem;
    line-height: 1.4;
    margin: 0;
    max-inline-size: 80%;
    padding: 0.5rem 0.875rem;
  }

  ::slotted([data-from='me']) {
    align-self: flex-end;
    background-color: var(--ember-deep);
    color: var(--paper);
  }

  /* Floating over the bottom of the log, centered either way round. */
  [part~='button'] {
    background-color: var(--paper);
    border: var(--border);
    border-radius: 999px;
    box-shadow: var(--shadow);
    color: var(--ink);
    cursor: pointer;
    font-family: var(--font-display);
    font-size: 0.875rem;
    font-weight: 600;
    inline-size: fit-content;
    inset-block-end: 0.75rem;
    inset-inline: 0;
    margin-inline: auto;
    padding: 0.375rem 0.875rem;
    position: absolute;
    transition: background-color 100ms;

    &:hover {
      background-color: var(--chalk);
    }

    &:focus-visible {
      outline: 3px solid var(--ember);
      outline-offset: 3px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }
`,
  Nt = o`
  :host {
    /* Secondary text. 6.8:1 and 6.9:1 on paper. */
    --ash: var(--slab-styled-ash, light-dark(#5e5a55, #a8a19a));

    /* A hairline of ink, for borders and rules. */
    --line: color-mix(in srgb, var(--ink) 16%, transparent);
    --border: 1px solid var(--line);

    /* The corners of fields, popups and other surfaces. */
    --radius: var(--slab-styled-radius, 12px);

    /*
      The ring around a focused field: a gap of paper, then ember, which holds
      3:1 on paper. Its outline goes transparent, for forced colors.
    */
    --ring: 0 0 0 2px var(--paper), 0 0 0 5px var(--ember);

    /* The small shadow a control on a surface casts. */
    --shadow-sm: 0 1px 2px rgb(0 0 0 / 8%), 0 2px 6px rgb(0 0 0 / 6%);

    /* Behind disabled and read-only controls, and hovered rows. */
    --chalk: var(--slab-styled-chalk, light-dark(#f4f1ec, #2b2926));

    /*
      The logo's orange, brighter in the dark. 4.25:1 and 5.2:1 on paper is
      enough for borders, fills and large text, but not always for small text,
      which takes "--ember-deep".
    */
    --ember: var(--slab-styled-ember, light-dark(#d9492a, #ec5f3b));

    /*
      Orange for small text on paper, and for paper text on it. 5.7:1 and
      7.4:1.
    */
    --ember-deep: var(--slab-styled-ember-deep, light-dark(#b3381a, #ff8566));
    --font-body: var(
      --slab-styled-font-body,
      'IBM Plex Sans',
      system-ui,
      sans-serif
    );
    --font-display: var(
      --slab-styled-font-display,
      'Zilla Slab',
      rockwell,
      'Roboto Slab',
      serif
    );
    --font-mono: var(
      --slab-styled-font-mono,
      'IBM Plex Mono',
      ui-monospace,
      monospace
    );
    --ink: var(--slab-styled-ink, light-dark(#1c1c1c, #f4f1ec));
    --paper: var(--slab-styled-paper, light-dark(#fff, #1a1918));

    /* The soft shadow a raised surface casts. */
    --shadow: 0 2px 6px rgb(0 0 0 / 8%), 0 16px 40px rgb(0 0 0 / 14%);
  }

  /*
    Forced colors, such as Windows' contrast themes, replace every color that
    isn't a system color, so ember fills and paper marks all become the same
    background, and a checked Checkbox looks like an unchecked one. The palette
    becomes the user's system colors instead, which are kept. Ember is the
    highlight, the color of what's selected, and ember-deep, being for text and
    for paper text on it, is the text color.
  */
  @media (forced-colors: active) {
    :host {
      --ash: GrayText;
      --chalk: Canvas;
      --ember: Highlight;
      --ember-deep: CanvasText;
      --ink: CanvasText;
      --paper: Canvas;
    }
  }
`,
  Pt = function (e, t, n, r) {
    var i = arguments.length,
      a =
        i < 3
          ? t
          : r === null
            ? (r = Object.getOwnPropertyDescriptor(t, n))
            : r,
      o;
    if (typeof Reflect == 'object' && typeof Reflect.decorate == 'function')
      a = Reflect.decorate(e, t, n, r);
    else
      for (var s = e.length - 1; s >= 0; s--)
        (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
    return (i > 3 && a && Object.defineProperty(t, n, a), a);
  },
  $ = class extends z {
    static {
      this.styles = [Nt, Mt];
    }
  };
$ = Pt([Fe('slab-styled-message-log')], $);
var Ft = $;
(customElements.define('probe-h', Y),
  customElements.define('probe-i', X),
  customElements.define('probe-j', Z),
  customElements.define('probe-k', Q),
  customElements.define(
    'probe-f',
    class extends HTMLElement {
      constructor() {
        super();
        let e = this.attachShadow({ mode: 'open' });
        e.innerHTML =
          '<style>:host{display:flex;flex-direction:column}div{flex:1 1 auto;min-block-size:0;overflow-y:auto}</style><div part="log"><slot></slot></div>';
      }
      connectedCallback() {
        let e = this.shadowRoot.querySelector('div');
        requestAnimationFrame(() => {
          e.scrollTop = e.scrollHeight;
        });
      }
    },
  ));
for (let e of document.querySelectorAll('[data-scroll-end]'))
  e.scrollTop = e.scrollHeight;
for (let e of document.querySelectorAll('[data-button]')) {
  let t = document.createElement('button');
  ((t.textContent = 'Jump to latest'),
    (t.className = 'jump'),
    e.addEventListener('scroll', () => {
      e.scrollHeight - e.scrollTop - e.clientHeight <= 2
        ? t.remove()
        : t.isConnected || e.parentElement?.append(t);
    }));
}
export { Ft as StyledMessageLog };

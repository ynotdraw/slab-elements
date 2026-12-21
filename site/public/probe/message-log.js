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
    getOwnPropertyDescriptor: d,
    getOwnPropertyNames: ee,
    getOwnPropertySymbols: te,
    getPrototypeOf: ne,
  } = Object,
  f = globalThis,
  re = f.trustedTypes,
  ie = re ? re.emptyScript : '',
  ae = f.reactiveElementPolyfillSupport,
  p = (e, t) => e,
  m = {
    toAttribute(e, t) {
      switch (t) {
        case Boolean:
          e = e ? ie : null;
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
  h = (e, t) => !l(e, t),
  oe = {
    attribute: !0,
    type: String,
    converter: m,
    reflect: !1,
    useDefault: !1,
    hasChanged: h,
  };
((Symbol.metadata ??= Symbol('metadata')),
  (f.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap()));
var g = class extends HTMLElement {
  static addInitializer(e) {
    (this._$Ei(), (this.l ??= []).push(e));
  }
  static get observedAttributes() {
    return (this.finalize(), this._$Eh && [...this._$Eh.keys()]);
  }
  static createProperty(e, t = oe) {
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
    let { get: r, set: i } = d(this.prototype, e) ?? {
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
    return this.elementProperties.get(e) ?? oe;
  }
  static _$Ei() {
    if (this.hasOwnProperty(p('elementProperties'))) return;
    let e = ne(this);
    (e.finalize(),
      e.l !== void 0 && (this.l = [...e.l]),
      (this.elementProperties = new Map(e.elementProperties)));
  }
  static finalize() {
    if (this.hasOwnProperty(p('finalized'))) return;
    if (
      ((this.finalized = !0), this._$Ei(), this.hasOwnProperty(p('properties')))
    ) {
      let e = this.properties,
        t = [...ee(e), ...te(e)];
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
        n.converter?.toAttribute === void 0 ? m : n.converter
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
              ? m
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
          (n.hasChanged ?? h)(i, t) ||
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
((g.elementStyles = []),
  (g.shadowRootOptions = { mode: 'open' }),
  (g[p('elementProperties')] = /* @__PURE__ */ new Map()),
  (g[p('finalized')] = /* @__PURE__ */ new Map()),
  ae?.({ ReactiveElement: g }),
  (f.reactiveElementVersions ??= []).push('2.1.2'));
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var _ = globalThis,
  v = (e) => e,
  y = _.trustedTypes,
  se = y ? y.createPolicy('lit-html', { createHTML: (e) => e }) : void 0,
  b = '$lit$',
  x = `lit$${Math.random().toFixed(9).slice(2)}$`,
  S = '?' + x,
  ce = `<${S}>`,
  C = document,
  w = () => C.createComment(''),
  T = (e) => e === null || (typeof e != 'object' && typeof e != 'function'),
  E = Array.isArray,
  le = (e) => E(e) || typeof e?.[Symbol.iterator] == 'function',
  D = '[ 	\n\f\r]',
  O = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,
  k = /-->/g,
  A = />/g,
  j = RegExp(
    `>|${D}(?:([^\\s"'>=/]+)(${D}*=${D}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,
    'g',
  ),
  ue = /'/g,
  de = /"/g,
  fe = /^(?:script|style|textarea|title)$/i,
  pe = (
    (e) =>
    (t, ...n) => ({
      _$litType$: e,
      strings: t,
      values: n,
    })
  )(1),
  M = Symbol.for('lit-noChange'),
  N = Symbol.for('lit-nothing'),
  me = /* @__PURE__ */ new WeakMap(),
  P = C.createTreeWalker(C, 129);
function F(e, t) {
  if (!E(e) || !e.hasOwnProperty('raw'))
    throw Error('invalid template strings array');
  return se === void 0 ? t : se.createHTML(t);
}
var I = (e, t) => {
    let n = e.length - 1,
      r = [],
      i,
      a = t === 2 ? '<svg>' : t === 3 ? '<math>' : '',
      o = O;
    for (let t = 0; t < n; t++) {
      let n = e[t],
        s,
        c,
        l = -1,
        u = 0;
      for (; u < n.length && ((o.lastIndex = u), (c = o.exec(n)), c !== null);)
        ((u = o.lastIndex),
          o === O
            ? c[1] === '!--'
              ? (o = k)
              : c[1] === void 0
                ? c[2] === void 0
                  ? c[3] !== void 0 && (o = j)
                  : (fe.test(c[2]) && (i = RegExp('</' + c[2], 'g')), (o = j))
                : (o = A)
            : o === j
              ? c[0] === '>'
                ? ((o = i ?? O), (l = -1))
                : c[1] === void 0
                  ? (l = -2)
                  : ((l = o.lastIndex - c[2].length),
                    (s = c[1]),
                    (o = c[3] === void 0 ? j : c[3] === '"' ? de : ue))
              : o === de || o === ue
                ? (o = j)
                : o === k || o === A
                  ? (o = O)
                  : ((o = j), (i = void 0)));
      let d = o === j && e[t + 1].startsWith('/>') ? ' ' : '';
      a +=
        o === O
          ? n + ce
          : l >= 0
            ? (r.push(s), n.slice(0, l) + b + n.slice(l) + x + d)
            : n + x + (l === -2 ? t : d);
    }
    return [
      F(
        e,
        a + (e[n] || '<?>') + (t === 2 ? '</svg>' : t === 3 ? '</math>' : ''),
      ),
      r,
    ];
  },
  L = class e {
    constructor({ strings: t, _$litType$: n }, r) {
      let i;
      this.parts = [];
      let a = 0,
        o = 0,
        s = t.length - 1,
        c = this.parts,
        [l, u] = I(t, n);
      if (
        ((this.el = e.createElement(l, r)),
        (P.currentNode = this.el.content),
        n === 2 || n === 3)
      ) {
        let e = this.el.content.firstChild;
        e.replaceWith(...e.childNodes);
      }
      for (; (i = P.nextNode()) !== null && c.length < s;) {
        if (i.nodeType === 1) {
          if (i.hasAttributes())
            for (let e of i.getAttributeNames())
              if (e.endsWith(b)) {
                let t = u[o++],
                  n = i.getAttribute(e).split(x),
                  r = /([.?@])?(.*)/.exec(t);
                (c.push({
                  type: 1,
                  index: a,
                  name: r[2],
                  strings: n,
                  ctor:
                    r[1] === '.'
                      ? he
                      : r[1] === '?'
                        ? ge
                        : r[1] === '@'
                          ? _e
                          : V,
                }),
                  i.removeAttribute(e));
              } else
                e.startsWith(x) &&
                  (c.push({
                    type: 6,
                    index: a,
                  }),
                  i.removeAttribute(e));
          if (fe.test(i.tagName)) {
            let e = i.textContent.split(x),
              t = e.length - 1;
            if (t > 0) {
              i.textContent = y ? y.emptyScript : '';
              for (let n = 0; n < t; n++)
                (i.append(e[n], w()),
                  P.nextNode(),
                  c.push({
                    type: 2,
                    index: ++a,
                  }));
              i.append(e[t], w());
            }
          }
        } else if (i.nodeType === 8) {
          if (i.data === S)
            c.push({
              type: 2,
              index: a,
            });
          else {
            let e = -1;
            for (; (e = i.data.indexOf(x, e + 1)) !== -1;)
              (c.push({
                type: 7,
                index: a,
              }),
                (e += x.length - 1));
          }
        }
        a++;
      }
    }
    static createElement(e, t) {
      let n = C.createElement('template');
      return ((n.innerHTML = e), n);
    }
  };
function R(e, t, n = e, r) {
  if (t === M) return t;
  let i = r === void 0 ? n._$Cl : n._$Co?.[r],
    a = T(t) ? void 0 : t._$litDirective$;
  return (
    i?.constructor !== a &&
      (i?._$AO?.(!1),
      a === void 0 ? (i = void 0) : ((i = new a(e)), i._$AT(e, n, r)),
      r === void 0 ? (n._$Cl = i) : ((n._$Co ??= [])[r] = i)),
    i !== void 0 && (t = R(e, i._$AS(e, t.values), i, r)),
    t
  );
}
var z = class {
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
        r = (e?.creationScope ?? C).importNode(t, !0);
      P.currentNode = r;
      let i = P.nextNode(),
        a = 0,
        o = 0,
        s = n[0];
      for (; s !== void 0;) {
        if (a === s.index) {
          let t;
          (s.type === 2
            ? (t = new B(i, i.nextSibling, this, e))
            : s.type === 1
              ? (t = new s.ctor(i, s.name, s.strings, this, e))
              : s.type === 6 && (t = new ve(i, this, e)),
            this._$AV.push(t),
            (s = n[++o]));
        }
        a !== s?.index && ((i = P.nextNode()), a++);
      }
      return ((P.currentNode = C), r);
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
  B = class e {
    get _$AU() {
      return this._$AM?._$AU ?? this._$Cv;
    }
    constructor(e, t, n, r) {
      ((this.type = 2),
        (this._$AH = N),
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
      ((e = R(this, e, t)),
        T(e)
          ? e === N || e == null || e === ''
            ? (this._$AH !== N && this._$AR(), (this._$AH = N))
            : e !== this._$AH && e !== M && this._(e)
          : e._$litType$ === void 0
            ? e.nodeType === void 0
              ? le(e)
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
      (this._$AH !== N && T(this._$AH)
        ? (this._$AA.nextSibling.data = e)
        : this.T(C.createTextNode(e)),
        (this._$AH = e));
    }
    $(e) {
      let { values: t, _$litType$: n } = e,
        r =
          typeof n == 'number'
            ? this._$AC(e)
            : (n.el === void 0 &&
                (n.el = L.createElement(F(n.h, n.h[0]), this.options)),
              n);
      if (this._$AH?._$AD === r) this._$AH.p(t);
      else {
        let e = new z(r, this),
          n = e.u(this.options);
        (e.p(t), this.T(n), (this._$AH = e));
      }
    }
    _$AC(e) {
      let t = me.get(e.strings);
      return (t === void 0 && me.set(e.strings, (t = new L(e))), t);
    }
    k(t) {
      E(this._$AH) || ((this._$AH = []), this._$AR());
      let n = this._$AH,
        r,
        i = 0;
      for (let a of t)
        (i === n.length
          ? n.push((r = new e(this.O(w()), this.O(w()), this, this.options)))
          : (r = n[i]),
          r._$AI(a),
          i++);
      i < n.length && (this._$AR(r && r._$AB.nextSibling, i), (n.length = i));
    }
    _$AR(e = this._$AA.nextSibling, t) {
      for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
        let t = v(e).nextSibling;
        (v(e).remove(), (e = t));
      }
    }
    setConnected(e) {
      this._$AM === void 0 && ((this._$Cv = e), this._$AP?.(e));
    }
  },
  V = class {
    get tagName() {
      return this.element.tagName;
    }
    get _$AU() {
      return this._$AM._$AU;
    }
    constructor(e, t, n, r, i) {
      ((this.type = 1),
        (this._$AH = N),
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
          : (this._$AH = N));
    }
    _$AI(e, t = this, n, r) {
      let i = this.strings,
        a = !1;
      if (i === void 0)
        ((e = R(this, e, t, 0)),
          (a = !T(e) || (e !== this._$AH && e !== M)),
          a && (this._$AH = e));
      else {
        let r = e,
          o,
          s;
        for (e = i[0], o = 0; o < i.length - 1; o++)
          ((s = R(this, r[n + o], t, o)),
            s === M && (s = this._$AH[o]),
            (a ||= !T(s) || s !== this._$AH[o]),
            s === N ? (e = N) : e !== N && (e += (s ?? '') + i[o + 1]),
            (this._$AH[o] = s));
      }
      a && !r && this.j(e);
    }
    j(e) {
      e === N
        ? this.element.removeAttribute(this.name)
        : this.element.setAttribute(this.name, e ?? '');
    }
  },
  he = class extends V {
    constructor() {
      (super(...arguments), (this.type = 3));
    }
    j(e) {
      this.element[this.name] = e === N ? void 0 : e;
    }
  },
  ge = class extends V {
    constructor() {
      (super(...arguments), (this.type = 4));
    }
    j(e) {
      this.element.toggleAttribute(this.name, !!e && e !== N);
    }
  },
  _e = class extends V {
    constructor(e, t, n, r, i) {
      (super(e, t, n, r, i), (this.type = 5));
    }
    _$AI(e, t = this) {
      if ((e = R(this, e, t, 0) ?? N) === M) return;
      let n = this._$AH,
        r =
          (e === N && n !== N) ||
          e.capture !== n.capture ||
          e.once !== n.once ||
          e.passive !== n.passive,
        i = e !== N && (n === N || r);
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
  ve = class {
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
      R(this, e);
    }
  },
  ye = {
    M: b,
    P: x,
    A: S,
    C: 1,
    L: I,
    R: z,
    D: le,
    V: R,
    I: B,
    H: V,
    N: ge,
    U: _e,
    B: he,
    F: ve,
  };
((0, _.litHtmlPolyfillSupport)?.(L, B),
  (_.litHtmlVersions ??= []).push('3.3.3'));
var be = (e, t, n) => {
    let r = n?.renderBefore ?? t,
      i = r._$litPart$;
    if (i === void 0) {
      let e = n?.renderBefore ?? null;
      r._$litPart$ = i = new B(t.insertBefore(w(), e), e, void 0, n ?? {});
    }
    return (i._$AI(e), i);
  },
  H = globalThis,
  U = class extends g {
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
        (this._$Do = be(t, this.renderRoot, this.renderOptions)));
    }
    connectedCallback() {
      (super.connectedCallback(), this._$Do?.setConnected(!0));
    }
    disconnectedCallback() {
      (super.disconnectedCallback(), this._$Do?.setConnected(!1));
    }
    render() {
      return M;
    }
  };
((U._$litElement$ = !0),
  (U.finalized = !0),
  H.litElementHydrateSupport?.({ LitElement: U }),
  (0, H.litElementPolyfillSupport)?.({ LitElement: U }),
  (H.litElementVersions ??= []).push('4.2.2'));
// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/decorators/custom-element.js
var xe = (e) => (t, n) => {
    n === void 0
      ? customElements.define(e, t)
      : n.addInitializer(() => {
          customElements.define(e, t);
        });
  },
  Se = {
    attribute: !0,
    type: String,
    converter: m,
    reflect: !1,
    hasChanged: h,
  },
  Ce = (e = Se, t, n) => {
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
function W(e) {
  return (t, n) =>
    typeof n == 'object'
      ? Ce(e, t, n)
      : ((e, t, n) => {
          let r = t.hasOwnProperty(n);
          return (
            t.constructor.createProperty(n, e),
            r ? Object.getOwnPropertyDescriptor(t, n) : void 0
          );
        })(e, t, n);
}
// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/decorators/state.js
function we(e) {
  return W({
    ...e,
    state: !0,
    attribute: !1,
  });
}
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/if-defined.js
var Te = (e) => e ?? N,
  { I: Ee } = ye,
  De = (e) => e.strings === void 0,
  Oe = {
    ATTRIBUTE: 1,
    CHILD: 2,
    PROPERTY: 3,
    BOOLEAN_ATTRIBUTE: 4,
    EVENT: 5,
    ELEMENT: 6,
  },
  ke =
    (e) =>
    (...t) => ({
      _$litDirective$: e,
      values: t,
    }),
  Ae = class {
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
  G = (e, t) => {
    let n = e._$AN;
    if (n === void 0) return !1;
    for (let e of n) (e._$AO?.(t, !1), G(e, t));
    return !0;
  },
  K = (e) => {
    let t, n;
    do {
      if ((t = e._$AM) === void 0) break;
      ((n = t._$AN), n.delete(e), (e = t));
    } while (n?.size === 0);
  },
  je = (e) => {
    for (let t; (t = e._$AM); e = t) {
      let n = t._$AN;
      if (n === void 0) t._$AN = n = /* @__PURE__ */ new Set();
      else if (n.has(e)) break;
      (n.add(e), Pe(t));
    }
  };
function Me(e) {
  this._$AN === void 0 ? (this._$AM = e) : (K(this), (this._$AM = e), je(this));
}
function Ne(e, t = !1, n = 0) {
  let r = this._$AH,
    i = this._$AN;
  if (i !== void 0 && i.size !== 0) {
    if (t) {
      if (Array.isArray(r))
        for (let e = n; e < r.length; e++) (G(r[e], !1), K(r[e]));
      else r != null && (G(r, !1), K(r));
    } else G(this, e);
  }
}
var Pe = (e) => {
    e.type == Oe.CHILD && ((e._$AP ??= Ne), (e._$AQ ??= Me));
  },
  Fe = class extends Ae {
    constructor() {
      (super(...arguments), (this._$AN = void 0));
    }
    _$AT(e, t, n) {
      (super._$AT(e, t, n), je(this), (this.isConnected = e._$AU));
    }
    _$AO(e, t = !0) {
      (e !== this.isConnected &&
        ((this.isConnected = e),
        e ? this.reconnected?.() : this.disconnected?.()),
        t && (G(this, e), K(this)));
    }
    setValue(e) {
      if (De(this._$Ct)) this._$Ct._$AI(e, this);
      else {
        let t = [...this._$Ct._$AH];
        ((t[this._$Ci] = e), this._$Ct._$AI(t, this, 0));
      }
    }
    disconnected() {}
    reconnected() {}
  },
  Ie = () => new Le(),
  Le = class {},
  q = /* @__PURE__ */ new WeakMap(),
  Re = ke(
    class extends Fe {
      render(e) {
        return N;
      }
      update(e, [t]) {
        let n = t !== this.G;
        return (
          n && this.rt(void 0),
          (n || this.lt !== this.ct) &&
            ((this.G = t),
            (this.ht = e.options?.host),
            this.rt((this.ct = e.element))),
          N
        );
      }
      rt(e) {
        if (this.G !== void 0) {
          if ((this.isConnected || (e = void 0), typeof this.G == 'function')) {
            let t = this.ht ?? globalThis,
              n = q.get(t);
            (n === void 0 && ((n = /* @__PURE__ */ new WeakMap()), q.set(t, n)),
              n.get(this.G) !== void 0 && this.G.call(this.ht, void 0),
              n.set(this.G, e),
              e !== void 0 && this.G.call(this.ht, e));
          } else this.G.value = e;
        }
      }
      get lt() {
        return typeof this.G == 'function'
          ? q.get(this.ht ?? globalThis)?.get(this.G)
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
  ze = Symbol.for('slab.announcer'),
  Be = 7e3,
  Ve = 100;
function He(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('dialog');
    if (e?.matches(':modal')) return e;
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return null;
}
function Ue(e) {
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
function We(e) {
  let t = e[ze];
  if (t?.polite.isConnected)
    return {
      isNew: !1,
      regions: t,
    };
  let n = {
    assertive: Ue('assertive'),
    polite: Ue('polite'),
  };
  return (
    e.append(n.polite, n.assertive),
    (e[ze] = n),
    {
      isNew: !0,
      regions: n,
    }
  );
}
function Ge(e, { notifier: t, politeness: n = 'polite', source: r } = {}) {
  if (e.trim() === '') return;
  let i = t ?? r ?? document;
  if (i.ariaNotify) {
    i.ariaNotify(e, { priority: n === 'assertive' ? 'high' : 'normal' });
    return;
  }
  let { isNew: a, regions: o } = We(He(r) ?? document.body),
    s = o[n],
    c = document.createElement('div');
  ((c.textContent = e),
    setTimeout(
      () => {
        (s.append(c),
          setTimeout(() => {
            c.remove();
          }, Be));
      },
      a ? Ve : 0,
    ));
}
// dist/library/is-webkit.js
function Ke() {
  let { userAgent: e } = navigator;
  return e.includes('AppleWebKit') && !e.includes('Chrome/');
}
// dist/library/required.js
var qe =
    'location' in globalThis &&
    ['localhost', '127.0.0.1'].some((e) =>
      globalThis.location.host.includes(e),
    ),
  Je = class {
    hostUpdate() {
      if ((this.#e[this.#t] === void 0 || this.#e[this.#t] === null) && qe)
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
function Ye(e, t) {
  Object.prototype.isPrototypeOf.call(g, e.constructor) &&
    e.constructor.addInitializer((n) => {
      new Je(n, t, e.constructor.name);
    });
}
// dist/library/version.js
var J = { version: '1.5.0' },
  Xe = { messageLogLatest: 'Jump to latest' },
  Y = Symbol.for('slab.strings');
function Ze() {
  let e = globalThis;
  return ((e[Y] ??= /* @__PURE__ */ new Map()), e[Y]);
}
function Qe(e) {
  let t = e;
  for (; t;) {
    let e = t.closest('[lang]:not([lang=""])')?.getAttribute('lang');
    if (e) return e.toLowerCase();
    let n = t.getRootNode();
    t = n instanceof ShadowRoot ? n.host : void 0;
  }
  return '';
}
function $e(e, t) {
  let n = Qe(e),
    [r] = n.split('-', 1);
  return {
    ...t,
    ...Ze().get(String(r)),
    ...Ze().get(n),
  };
}
var et = class {
    get value() {
      return $e(this.#t, this.#e);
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
  tt = o`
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
  X = function (e, t, n, r) {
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
  nt = 2,
  Z = class extends U {
    constructor() {
      (super(...arguments),
        (this.busy = !1),
        (this.version = J.version),
        (this.isAtEnd = !0),
        (this.#e = /* @__PURE__ */ new Set()),
        (this.#t = 0),
        (this.#n = this.attachInternals()),
        (this.#r = !1),
        (this.#i = !1),
        (this.#a = Ie()),
        (this.#o = /* @__PURE__ */ new WeakSet()),
        (this.#s = Ie()),
        (this.#c = new ResizeObserver(() => {
          this.isAtEnd && !this.#i && this.#v();
        })),
        (this.#l = new et(this, Xe)),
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
          this.isAtEnd && e.scrollTop >= this.#t - nt
            ? (this.#t = Math.max(this.#t, e.scrollTop))
            : ((this.isAtEnd =
                e.scrollHeight - e.scrollTop - e.clientHeight <= nt),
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
      return pe`<div
        aria-busy=${this.busy ? 'true' : 'false'}
        aria-label=${Te(this.label)}
        part="log"
        role="log"
        tabindex="0"
        ${Re(this.#a)}
        @scroll=${this.#p}
        @touchcancel=${this.#h}
        @touchend=${this.#h}
        @touchstart=${this.#u}
      >
        <!-- The log, which scrolls -->
        <div part="messages" ${Re(this.#s)}>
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
          ? N
          : pe`<button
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
      return super.finalizeStyles([tt, e ?? []]);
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
        Ke() &&
          Ge(e, {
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
(X(
  [
    W({
      reflect: !0,
      type: Boolean,
    }),
  ],
  Z.prototype,
  'busy',
  void 0,
),
  X([W({ reflect: !0 }), Ye], Z.prototype, 'label', void 0),
  X(
    [
      W({
        attribute: 'latest-label',
        reflect: !0,
      }),
    ],
    Z.prototype,
    'latestLabel',
    void 0,
  ),
  X([W({ reflect: !0 })], Z.prototype, 'version', void 0),
  X([we()], Z.prototype, 'isAtEnd', void 0));
// dist/library/custom-element.js
var Q = Symbol.for('slab-elements/version');
function rt(e) {
  return (t) => {
    let n = globalThis.customElements.get(e);
    if (!n) {
      (Object.defineProperty(t, Q, { value: J.version }),
        globalThis.customElements.define(e, t));
      return;
    }
    if (n[Q] === J.version) return;
    let r = n[Q] ? `Slab ${n[Q]}` : 'something other than Slab';
    throw Error(
      `"${e}" is already registered by ${r}, so Slab ${J.version} can't register it. Make sure only one version of Slab is on the page.`,
    );
  };
}
// dist/message-log.js
rt('slab-message-log')(Z);
// dist/styled/message-log.styles.js
var it = o`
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
  at = o`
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
  ot = function (e, t, n, r) {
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
  $ = class extends Z {
    static {
      this.styles = [at, it];
    }
  };
$ = ot([xe('slab-styled-message-log')], $);
var st = $;
// .probe/entry.ts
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
export { st as StyledMessageLog };

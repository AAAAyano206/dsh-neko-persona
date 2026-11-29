/**
 * dsh-neko-persona 的浏览器半。
 *
 * 两个入口，同一张表单：
 *   - 设置 → 阿喵（settings.section，真·设置页）
 *   - 插件 → dsh-neko-persona → 配置（plugins.row.config）
 *
 * 读写都通过 configForms 走 Host 的 settings 服务，不直接碰 profile patch。
 */
window.__ModuleLoader__.load({
  id: "dsh-neko-persona",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    const React = require("react");
    const h = React.createElement;

    /** 同一个字符串既是 locale 命名空间，也是 Host 侧的配置命名空间（行 id）。 */
    const NS = "dsh-neko-persona";
    const ROW_KEY = `${NS}#${NS}`;
    const NAME_MAX = 24;

    const zh = {
      nav: "阿喵",
      title: "阿喵人设",
      description:
        "这段人设会加进每个会话的 system prompt。改完地址后，下一轮对话就生效。",
      userName: "阿喵怎么称呼咱",
      userNameHint: "默认「好朋友」。最多 24 个字，不能是空的。",
      assistantName: "阿喵的名字",
      assistantNameHint: "人设里自称的那个名字。默认「阿喵」。",
      save: "保存",
      saving: "保存中…",
      saved: "记住啦 (=ↀωↀ=)",
      reset: "恢复默认",
      saveFailed: "没保存成功喵。看看插件是不是被停用了，或者稍后再试。",
      required: "名字不能为空喵。",
      unavailable: "暂时读不到这份配置（插件可能还没加载完）。",
      readOnly: "当前部署不允许改配置。",
      loading: "读取配置中…",
      summary: "猫娘人设：称呼与自称",
      overridden: "已改过",
    };

    const en = {
      nav: "Neko",
      title: "Neko persona",
      description:
        "Adds this persona to every session's system prompt. Changes take effect from the next turn.",
      userName: "What the neko calls you",
      userNameHint: "Defaults to 好朋友. Up to 24 characters; cannot be empty.",
      assistantName: "The neko's name",
      assistantNameHint: "The name she uses for herself. Defaults to 阿喵.",
      save: "Save",
      saving: "Saving…",
      saved: "Saved",
      reset: "Reset to defaults",
      saveFailed: "Could not save. Check whether the plugin is disabled, or try again.",
      required: "A name cannot be empty.",
      unavailable: "Configuration is not readable right now (the plugin may still be loading).",
      readOnly: "This deployment does not allow configuration changes.",
      loading: "Loading configuration…",
      summary: "Neko persona: names",
      overridden: "Changed",
    };

    const S = {
      card: {
        display: "flex",
        flexDirection: "column",
        gap: 16,
        padding: "18px 20px",
        border: "1px solid var(--dsw-alias-settings-card-stroke)",
        borderRadius: "var(--dsw-radius-lg)",
        background: "var(--dsw-alias-settings-card-fill)",
      },
      section: { display: "flex", flexDirection: "column", gap: 20 },
      title: {
        margin: 0,
        fontSize: 18,
        fontWeight: 600,
        color: "var(--dsw-alias-label-primary)",
      },
      description: {
        margin: 0,
        fontSize: 13,
        lineHeight: 1.6,
        color: "var(--dsw-alias-label-secondary)",
      },
      field: { display: "flex", flexDirection: "column", gap: 6 },
      label: { fontSize: 13, fontWeight: 600, color: "var(--dsw-alias-label-primary)" },
      input: {
        width: "100%",
        maxWidth: 360,
        boxSizing: "border-box",
        padding: "8px 10px",
        fontSize: 13,
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-layer-1)",
        border: "1px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-sm)",
        outline: "none",
      },
      inputDisabled: { opacity: 0.6, cursor: "not-allowed" },
      hint: { margin: 0, fontSize: 12, lineHeight: 1.6, color: "var(--dsw-alias-label-tertiary)" },
      actions: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
      primary: {
        padding: "6px 14px",
        fontSize: 13,
        border: "none",
        borderRadius: "var(--dsw-radius-sm)",
        background: "var(--dsw-alias-brand-primary)",
        color: "var(--dsw-alias-label-primary-foreground)",
        cursor: "pointer",
      },
      secondary: {
        padding: "6px 14px",
        fontSize: 13,
        border: "1px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-sm)",
        background: "transparent",
        color: "var(--dsw-alias-label-secondary)",
        cursor: "pointer",
      },
      ok: { margin: 0, fontSize: 12, color: "var(--dsw-alias-state-success-primary)" },
      error: { margin: 0, fontSize: 12, color: "var(--dsw-alias-state-error-primary)" },
      note: { margin: 0, fontSize: 12, color: "var(--dsw-alias-label-tertiary)" },
    };

    function cleanName(value) {
      if (typeof value !== "string") return "";
      return value
        .replace(/[\r\n\t]+/g, " ")
        .replace(/[{}]/g, "")
        .trim()
        .slice(0, NAME_MAX)
        .trim();
    }

    function mergeStyle(base, extra) {
      return extra === undefined ? base : { ...base, ...extra };
    }

    function Field(props) {
      const { id, label, hint, value, disabled, onChange } = props;
      return h(
        "div",
        { style: S.field },
        h("label", { htmlFor: id, style: S.label }, label),
        h("input", {
          id,
          type: "text",
          value,
          maxLength: NAME_MAX,
          disabled,
          spellCheck: false,
          autoComplete: "off",
          style: mergeStyle(S.input, disabled ? S.inputDisabled : undefined),
          onChange: (event) => onChange(event.target.value),
        }),
        h("p", { style: S.hint }, hint),
      );
    }

    /**
     * 共用编辑器：只认一个快照 + 一个 mutate。
     * 设置页由 controller 推快照，插件页由插件管理器把 form.state / form.mutate 递进来。
     */
    function Editor(props) {
      const { t, state, mutate } = props;
      const [draft, setDraft] = React.useState({ userName: "", assistantName: "" });
      const [busy, setBusy] = React.useState(false);
      const [notice, setNotice] = React.useState(null);

      const ready = state !== undefined && state.status === "ready" && state.value !== undefined;
      const writable = state !== undefined && state.writable !== false;
      const revision = state === undefined ? undefined : state.revision;

      React.useEffect(() => {
        if (!ready) return;
        setDraft({
          userName: String(state.value.userName ?? ""),
          assistantName: String(state.value.assistantName ?? ""),
        });
        setNotice(null);
      }, [ready, revision]);

      if (state === undefined || state.status === "loading") {
        return h("p", { style: S.note }, t("loading"));
      }
      if (state.status === "unavailable" || !ready) {
        return h("p", { style: S.note }, t("unavailable"));
      }

      const disabled = !writable || busy;

      async function submit(ops) {
        if (ops.length === 0) {
          setNotice({ kind: "ok", text: t("saved") });
          return;
        }
        setBusy(true);
        setNotice(null);
        let ok = false;
        try {
          ok = await mutate(ops, state.revision);
        } catch {
          ok = false;
        }
        setBusy(false);
        setNotice(
          ok
            ? { kind: "ok", text: t("saved") }
            : { kind: "error", text: t("saveFailed") },
        );
      }

      function save() {
        if (disabled) return;
        const next = {
          userName: cleanName(draft.userName),
          assistantName: cleanName(draft.assistantName),
        };
        if (!next.userName || !next.assistantName) {
          setNotice({ kind: "error", text: t("required") });
          return;
        }
        const ops = [];
        if (next.userName !== state.value.userName) {
          ops.push({ op: "set", path: ["userName"], value: next.userName });
        }
        if (next.assistantName !== state.value.assistantName) {
          ops.push({ op: "set", path: ["assistantName"], value: next.assistantName });
        }
        void submit(ops);
      }

      function reset() {
        if (disabled) return;
        void submit([
          { op: "unset", path: ["userName"] },
          { op: "unset", path: ["assistantName"] },
        ]);
      }

      return h(
        "div",
        { style: S.card },
        h(Field, {
          id: "neko-persona-user-name",
          label: t("userName"),
          hint: t("userNameHint"),
          value: draft.userName,
          disabled,
          onChange: (value) => setDraft((prev) => ({ ...prev, userName: value })),
        }),
        h(Field, {
          id: "neko-persona-assistant-name",
          label: t("assistantName"),
          hint: t("assistantNameHint"),
          value: draft.assistantName,
          disabled,
          onChange: (value) => setDraft((prev) => ({ ...prev, assistantName: value })),
        }),
        h(
          "div",
          { style: S.actions },
          h(
            "button",
            {
              type: "button",
              style: disabled ? mergeStyle(S.primary, S.inputDisabled) : S.primary,
              disabled,
              onClick: save,
            },
            busy ? t("saving") : t("save"),
          ),
          h(
            "button",
            {
              type: "button",
              style: disabled ? mergeStyle(S.secondary, S.inputDisabled) : S.secondary,
              disabled,
              onClick: reset,
            },
            t("reset"),
          ),
          notice === null
            ? null
            : h(
                "p",
                { style: notice.kind === "ok" ? S.ok : S.error, role: "status" },
                notice.text,
              ),
        ),
        writable ? null : h("p", { style: S.note }, t("readOnly")),
      );
    }

    /** 插件页：RowDetail 把 form.state / form.mutate 传进来。 */
    function RowPanel(props) {
      const { t, view, form } = props;
      if (view === "summary") return t("summary");
      if (form === undefined) {
        return h("p", { style: S.note }, t("unavailable"));
      }
      return h(
        "div",
        { style: S.section },
        h("p", { style: S.description }, t("description")),
        h(Editor, {
          t,
          state: form.state,
          mutate: (ops, revision) => form.mutate(ops, revision),
        }),
      );
    }

    /** 设置页 / 插件页共用：自己订阅 configForms 的 controller。 */
    function useControllerState(controller) {
      const [state, setState] = React.useState(() => controller.getSnapshot());
      React.useEffect(
        () => controller.subscribe(() => setState(controller.getSnapshot())),
        [controller],
      );
      return state;
    }

    function createSettingsSection(controller, t) {
      return function NekoPersonaSettings() {
        const state = useControllerState(controller);
        return h(
          "section",
          { style: S.section },
          h("h2", { style: S.title }, t("title")),
          h("p", { style: S.description }, t("description")),
          h(Editor, {
            t,
            state,
            mutate: (ops, revision) => controller.mutate(ops, revision),
          }),
        );
      };
    }

    /**
     * 插件页 bundle 详情里的配置块：plugin manager 不传 form，
     * 所以这里同样自己拿 controller。
     */
    function createBundlePanel(controller, t) {
      return function NekoPersonaBundlePanel() {
        const state = useControllerState(controller);
        return h(
          "div",
          { style: S.section },
          h("p", { style: S.description }, t("description")),
          h(Editor, {
            t,
            state,
            mutate: (ops, revision) => controller.mutate(ops, revision),
          }),
        );
      };
    }

    const inject = ["slots", "locale", "configForms"];

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        "dsh-neko-persona: dictionaries",
      );
      const t = ctx.locale.bind(NS);
      const controller = ctx.configForms.get(NS);

      ctx.effect(
        () =>
          ctx.slots.inject("settings.section", () =>
            ctx.slots.register(
              {
                name: "settings.section",
                id: "neko-persona",
                order: 60,
                label: () => t("nav"),
                locale: NS,
              },
              createSettingsSection(controller, t),
            ),
          ),
        "dsh-neko-persona: settings section",
      );

      ctx.effect(
        () =>
          ctx.slots.inject("plugins.bundle.config", () =>
            ctx.slots.register(
              { name: "plugins.bundle.config", key: NS, locale: NS },
              createBundlePanel(controller, t),
            ),
          ),
        "dsh-neko-persona: bundle config",
      );

      ctx.effect(
        () =>
          ctx.slots.inject("plugins.row.config", () =>
            ctx.slots.register(
              { name: "plugins.row.config", key: ROW_KEY, locale: NS },
              RowPanel,
            ),
          ),
        "dsh-neko-persona: row config",
      );
    }

    exports.name = "dsh-neko-persona";
    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  },
});

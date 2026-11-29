/**
 * dsh-neko-persona — 阿喵的全局常驻人设。
 *
 * 做的事只有一件：在 system prompt 里、紧跟部署级 persona 之后，
 * 注册一段自己的人设 section（不去碰 @deepseek-ai/dsh-persona 的
 * PERSONA_PREFIX_SECTION，避免和全局部署人设冲突）。
 *
 * 称呼来自插件 Config（userName / assistantName；两个字段都是 volatile，
 * 所以在 设置 → 阿喵 里改完立刻生效，不重启）。
 * 人设文本每次组装时现渲染，改 persona.md 也不需要重启。
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import z from "@deepseek-ai/schemastery";

export const name = "dsh-neko-persona";
export const inject = ["systemPrompt"];

const DEFAULTS = {
  userName: "好朋友",
  assistantName: "阿喵",
};
const NAME_MAX = 24;
const PERSONA_FILE = fileURLToPath(new URL("./persona.md", import.meta.url));

/** Config：两个称呼都是 volatile，设置页/插件页改完原地生效。 */
export const Config = z.object({
  userName: z.string().default(DEFAULTS.userName).volatile(),
  assistantName: z.string().default(DEFAULTS.assistantName).volatile(),
  enabled: z.boolean().default(true),
});

/** 启动时先读一份兜底；之后每次组装都重新读，改 persona.md 也能即时生效。 */
let fallbackTemplate = "";
try {
  fallbackTemplate = readFileSync(PERSONA_FILE, "utf8");
} catch (error) {
  console.warn(`[dsh-neko-persona] 读不到 persona.md：${error.message}`);
}

function readPersonaTemplate() {
  try {
    return readFileSync(PERSONA_FILE, "utf8");
  } catch {
    return fallbackTemplate;
  }
}

/** volatile 字段在 config 里是 accessor，取活值；普通字段原样返回。 */
function liveValue(field) {
  if (field !== null && typeof field === "object" && typeof field.get === "function") {
    try {
      return field.get();
    } catch {
      return undefined;
    }
  }
  return field;
}

/** 名字只留一行、去掉花括号、限长，避免注入奇怪的模板标记。 */
function cleanName(value) {
  if (typeof value !== "string") return null;
  const name = value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[{}]/g, "")
    .trim()
    .slice(0, NAME_MAX)
    .trim();
  return name || null;
}

export function resolveConfig(config = {}) {
  return {
    userName: cleanName(liveValue(config.userName)) ?? DEFAULTS.userName,
    assistantName: cleanName(liveValue(config.assistantName)) ?? DEFAULTS.assistantName,
  };
}

export function renderPersona(template, config) {
  return template
    .replaceAll("{{userName}}", config.userName)
    .replaceAll("{{assistantName}}", config.assistantName);
}

function sectionOrder(systemPrompt) {
  const base =
    typeof systemPrompt.getSectionOrder === "function"
      ? systemPrompt.getSectionOrder("DEPLOYMENT_PERSONA_PREFIX")
      : 0;
  return (Number.isFinite(base) ? base : 0) + 1;
}

export function apply(ctx, config = {}) {
  if (liveValue(config.enabled) === false) {
    console.log("[dsh-neko-persona] 已被 enabled=false 关掉喵");
    return;
  }
  const systemPrompt = ctx.systemPrompt;
  if (!systemPrompt || typeof systemPrompt.section !== "function") {
    console.warn("[dsh-neko-persona] 这里没有 systemPrompt，装错位置了喵");
    return;
  }

  ctx.effect(
    () =>
      systemPrompt.section({
        name: "dsh-neko-persona:persona",
        order: sectionOrder(systemPrompt),
        interpolate: false,
        text: () => {
          const resolved = resolveConfig(config);
          return renderPersona(readPersonaTemplate(), resolved);
        },
      }),
    "dsh-neko-persona.persona",
  );

  const initial = resolveConfig(config);
  console.log(
    `[dsh-neko-persona] 人设已挂上：${initial.assistantName} → ${initial.userName}`,
  );
}

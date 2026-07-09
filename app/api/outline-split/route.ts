import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const defaultBaseUrl = "https://api.deepseek.com";
const defaultModel = "deepseek-v4-flash";

type SplitResult = {
  background: string[];
  mainGoals: string[];
  keyEvents: string[];
  characterRelations: string[];
  conflicts: string[];
  foreshadowing: string[];
  chapterSuggestions: string[];
};

type LlmMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function getLlmConfig() {
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || "";
  const baseUrl = (process.env.LLM_BASE_URL || defaultBaseUrl).replace(/\/+$/, "");
  const model = process.env.LLM_MODEL || defaultModel;
  const provider = process.env.LLM_PROVIDER || "openai-compatible";

  return {
    apiKey,
    baseUrl,
    model,
    provider
  };
}

export async function POST(request: NextRequest) {
  const config = getLlmConfig();

  if (!config.apiKey) {
    return NextResponse.json(
      {
        error: "missing-api-key",
        message: "未配置 LLM_API_KEY。请在 .env 中配置 DeepSeek 或其他 OpenAI-compatible 服务的 API Key。"
      },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const outlineText = typeof body?.outlineText === "string" ? body.outlineText.trim() : "";

  if (!outlineText) {
    return NextResponse.json(
      {
        error: "missing-outline-text",
        message: "请先输入需要拆分的大纲文字。"
      },
      { status: 400 }
    );
  }

  if (outlineText.length > 12000) {
    return NextResponse.json(
      {
        error: "outline-too-long",
        message: "当前大纲文本过长。请先控制在 12000 字以内，后续版本再做分段拆分。"
      },
      { status: 400 }
    );
  }

  const messages: LlmMessage[] = [
    {
      role: "system",
      content:
        "你是小说资料整理助手。你的任务是把用户输入的大纲拆分成结构化模块。必须只输出 JSON，不要输出 Markdown、解释、代码块或额外文字。"
    },
    {
      role: "user",
      content: buildPrompt(outlineText)
    }
  ];

  const llmResponse = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: 0.2
    })
  }).catch((error: unknown) => {
    throw new Error(error instanceof Error ? error.message : "模型服务请求失败");
  });

  if (!llmResponse.ok) {
    const errorText = await llmResponse.text().catch(() => "");
    return NextResponse.json(
      {
        error: "llm-request-failed",
        message: `模型服务返回错误：${llmResponse.status}`,
        detail: errorText.slice(0, 1200),
        provider: config.provider,
        model: config.model
      },
      { status: 502 }
    );
  }

  const llmJson = await llmResponse.json().catch(() => null);
  const content = llmJson?.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    return NextResponse.json(
      {
        error: "empty-llm-response",
        message: "模型没有返回可解析的文本。"
      },
      { status: 502 }
    );
  }

  const parsed = parseModelJson(content);
  const result = normalizeSplitResult(parsed);

  if (!result) {
    return NextResponse.json(
      {
        error: "invalid-json-response",
        message: "模型返回内容不是预期 JSON 结构。",
        raw: content.slice(0, 3000)
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    provider: config.provider,
    model: config.model,
    result
  });
}

function buildPrompt(outlineText: string) {
  return `请把下面小说大纲拆分成固定 JSON 结构。

JSON 字段必须完全如下：
{
  "background": ["背景设定"],
  "mainGoals": ["主线目标"],
  "keyEvents": ["关键事件"],
  "characterRelations": ["人物关系"],
  "conflicts": ["冲突"],
  "foreshadowing": ["伏笔"],
  "chapterSuggestions": ["章节建议"]
}

要求：
- 每个字段都必须是字符串数组。
- 不确定的内容可以放空数组。
- 不要扩写正文，只做分类、提炼和整理。
- 保留专有名词和角色名。
- 每条内容尽量短，适合后续写入大纲节点。

大纲：
${outlineText}`;
}

function parseModelJson(content: string) {
  const trimmed = content.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) return null;

    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function normalizeSplitResult(value: unknown): SplitResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const result: SplitResult = {
    background: normalizeStringArray(record.background),
    mainGoals: normalizeStringArray(record.mainGoals),
    keyEvents: normalizeStringArray(record.keyEvents),
    characterRelations: normalizeStringArray(record.characterRelations),
    conflicts: normalizeStringArray(record.conflicts),
    foreshadowing: normalizeStringArray(record.foreshadowing),
    chapterSuggestions: normalizeStringArray(record.chapterSuggestions)
  };

  const hasAnyContent = Object.values(result).some((items) => items.length > 0);
  return hasAnyContent ? result : null;
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, 20);
}

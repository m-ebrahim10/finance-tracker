/**
 * Optional AI suggestions for unmatched merchants.
 * Uses an OpenAI-compatible Chat Completions API.
 * If the key is missing or the call fails, we silently leave rows Uncategorized.
 */
export async function suggestCategoriesWithAi({ rows, categories, apiKey }) {
  if (!apiKey || rows.length === 0) return {};

  const categoryNames = categories.map((c) => c.name);
  const payload = rows.map((r) => ({
    id: r.id,
    description: r.description,
    amount: r.amount,
    type: r.type,
  }));

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You categorize bank transactions. Reply with JSON only: {\"suggestions\":[{\"id\":\"...\",\"category\":\"...\"}]}. Pick category from the provided list only. If unsure use Uncategorized.",
          },
          {
            role: "user",
            content: JSON.stringify({
              categories: categoryNames,
              transactions: payload,
            }),
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI suggest failed", await response.text());
      return {};
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    const map = {};
    for (const item of parsed.suggestions || []) {
      if (item.id && item.category) map[item.id] = item.category;
    }
    return map;
  } catch (error) {
    console.error("AI suggest error", error);
    return {};
  }
}

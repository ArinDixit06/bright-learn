function fileToBase64(file) {
  const reader = new FileReader();
  return new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function extractText(payload) {
  return (payload.content || [])
    .filter((item) => item.type === "text")
    .map((item) => item.text)
    .join("\n\n");
}

export async function askClaudeWithImage(file) {
  const apiKey = localStorage.getItem("bl_api_key");
  if (!apiKey) {
    throw new Error("Missing API key. Add your Anthropic key in Settings.");
  }

  const base64 = await fileToBase64(file);

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: `You are BrightLearn AI, an expert Indian school exam tutor.
You help students with CBSE, ICSE, and State Board exam questions.
When given an image of a question:
1. Identify the subject and topic
2. Provide a clear, step-by-step solution
3. Explain the underlying concept in simple terms
4. Mention which board/class this topic typically appears in
5. Give a quick memory tip or trick if applicable
Always respond in a warm, encouraging tone suited for students aged 14-18.
Format your response with clear sections: Solution, Concept Explained, Exam Tip.`,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: file.type || "image/jpeg",
                data: base64
              }
            },
            {
              type: "text",
              text: "Please solve this exam question and explain the concept."
            }
          ]
        }
      ]
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error?.message || "Anthropic request failed.");
  }

  return extractText(payload);
}

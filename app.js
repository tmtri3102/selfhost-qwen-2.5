const express = require("express");
const { spawn } = require("child_process");
const cors = require("cors");
const app = express();
app.use(express.json({ limit: "10mb" })); // For long prompts
app.use(cors());

const MODEL_PATH =
  "/Users/minhtritran/Desktop/Projects/mlx-qwen/qwen2.5-coder-7b-mlx-q4";

app.post("/v1/chat/completions", async (req, res) => {
  const { messages, max_tokens = 2048, temperature = 0.6, model } = req.body;
  if (!messages || !messages.length)
    return res.status(400).json({ error: "Messages required" });

  // Extract last user message as prompt (same as before)
  const prompt =
    messages
      .map(
        (msg) =>
          `${msg.role === "user" ? "User:" : "Assistant:"} ${msg.content}`
      )
      .join("\n") + "\nAssistant:";

  // 1. Set response headers for streaming
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  const python = spawn("python3", [
    "-m",
    "mlx_lm",
    "generate",
    "--model",
    MODEL_PATH,
    "--max-tokens",
    max_tokens.toString(),
    "--temp",
    temperature.toString(),
    "--prompt",
    prompt,
  ]);

  let isFirstChunk = true;
  const chunkId = `chatcmpl-${Date.now()}`;

  python.stdout.on("data", (data) => {
    const text = data.toString();

    // Logic to handle MLX logging and strip it out
    if (text.includes("==========")) {
      // Clean MLX output: Grab just the generation (strip logs)
      const cleanText =
        text.split("==========")[1]?.split("Prompt:")[0]?.trim() || "";

      if (cleanText) {
        // Stream the clean text
        res.write(formatChunk(cleanText, chunkId, model, isFirstChunk));
        isFirstChunk = false;
      }
    } else {
      // Assume text is a continuation of the response once generation has started
      if (!isFirstChunk && text.trim().length > 0) {
        res.write(formatChunk(text, chunkId, model, false));
      }
    }
  });

  python.stderr.on("data", (data) => console.error("MLX:", data.toString()));

  python.on("close", (code) => {
    // 2. Send the final [DONE] marker
    res.write("data: [DONE]\n\n");
    res.end();

    if (code !== 0) {
      console.error("MLX Generation failed with code:", code);
    }
  });
});

/**
 * Helper function to format an MLX output chunk into OpenAI SSE format.
 */
function formatChunk(content, id, model, isFirst) {
  // For the first chunk, OpenAI usually sends the role ("assistant")
  const roleContent = isFirst ? { role: "assistant", content } : { content };

  const chunk = {
    id: id,
    object: "chat.completion.chunk",
    created: Date.now(),
    model: model,
    choices: [
      {
        index: 0,
        delta: roleContent,
        // Only send finish_reason on the final [DONE] chunk if you wanted to stream the reason,
        // but for simplicity, we rely on the [DONE] marker.
      },
    ],
  };
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

app.listen(3000, () => {
  console.log("Qwen OpenAI API → http://localhost:3000/v1/chat/completions");
});

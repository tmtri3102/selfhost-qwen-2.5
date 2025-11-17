1. Install MLX + model tools
pip3 install mlx-lm huggingface_hub

Apple-native LLM inference library (by Apple) for M-chips
huggingface_hub: Auto-downloads models from HF instead of git clone

2. Install 4-bit quantize Qwen2.5-Coder 7B
python3 -m mlx_lm.convert \
  --hf-path Qwen/Qwen2.5-Coder-7B-Instruct \
  --mlx-path ./qwen2.5-coder-7b-mlx-q4 \
  -q
  
3. Test
curl -X POST http://localhost:3000/v1/chat/completions 
  -H "Content-Type: application/json" 
  -d '{"model": "qwen2.5-coder-7b", "messages": [{"role": "user", "content": "Hello"}]}'

4. Install Continue extension & config
name: Local Qwen
version: 1.0.0
schema: v1
models:
  - name: Qwen Local
    provider: openai
    model: qwen
    apiBase: http://localhost:3000/v1
    apiKey: ""
    roles:
      - chat
      - edit
      - apply

5. Server setup on app.js

6. Run server and set aliases
alias qwen='cd ~/Desktop/Projects/mlx-qwen > /dev/null && node app.js > /dev/null 2>&1 & cd - > /dev/null && echo "Qwen AI live on :3000 (PID: $!)"'
alias qwen-stop='pkill -f "node app.js" && echo "Qwen AI stopped"'

alias ports='lsof -i -P | grep LISTEN'

source ~/.zshrc
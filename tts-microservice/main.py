import asyncio
import base64
import os
import tempfile
import traceback
from flask import Flask, request, jsonify
import edge_tts

app = Flask(__name__)

print("[TTS SERVER START] Python TTS microservice initializing...")

VALID_VOICES = {
    "en-US-AriaNeural",
    "en-US-GuyNeural",
    "en-US-JennyNeural",
    "en-US-DavisNeural",
    "en-GB-RyanNeural",
    "en-GB-SoniaNeural",
}

PREVIEW_TEXTS = {
    "en-US-AriaNeural":  "Hi, I'll be your companion narrator throughout your story.",
    "en-US-GuyNeural":   "Your journey begins now. I'll guide you through Eden Novel.",
    "en-US-JennyNeural": "Welcome back. Let's continue your adventure together.",
    "en-US-DavisNeural": "I'll stay beside you as the story unfolds.",
    "en-GB-RyanNeural":  "The next chapter of your journey begins now.",
    "en-GB-SoniaNeural": "Welcome back, dreamer. Let us continue the story together.",
}

# Per-voice preview cache: voice -> audioBase64
preview_cache: dict[str, str] = {}


async def _generate_mp3(text: str, voice: str) -> bytes:
    """Generate MP3 audio via edge-tts and return raw bytes."""
    tmp_path = tempfile.mktemp(suffix=".mp3")
    print(f"[TEMP FILE CREATED] {tmp_path}")

    try:
        print(f"[EDGE_TTS START] voice={voice} text_len={len(text)}")
        communicate = edge_tts.Communicate(text, voice=voice)
        print(f"[EDGE_TTS CONNECT] Communicate object created")

        print(f"[EDGE_TTS GENERATING] Saving to {tmp_path}")
        await communicate.save(tmp_path)
        print(f"[EDGE_TTS SUCCESS] Generation complete")

        # Verify file
        exists = os.path.exists(tmp_path)
        print(f"[MP3 EXISTS CHECK] {exists}")
        if not exists:
            raise RuntimeError(f"edge-tts did not produce a file at {tmp_path}")

        size = os.path.getsize(tmp_path)
        print(f"[MP3 FILE SIZE] {size} bytes")
        if size == 0:
            raise RuntimeError("Generated MP3 is empty (0 bytes)")

        print(f"[READING MP3] Opening {tmp_path}")
        with open(tmp_path, "rb") as f:
            audio_bytes = f.read()
        print(f"[READING MP3] Read {len(audio_bytes)} bytes")

        print("[BASE64 CONVERT START]")
        audio_b64 = base64.b64encode(audio_bytes).decode("utf-8")
        print(f"[BASE64 CONVERT SUCCESS] b64 length={len(audio_b64)}")

        return audio_b64

    finally:
        print("[CLEANUP START]")
        try:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
                print("[CLEANUP SUCCESS]")
            else:
                print("[CLEANUP] File already gone")
        except Exception as cleanup_err:
            print(f"[CLEANUP ERROR] {cleanup_err}")


@app.post("/speak")
def speak():
    print("[TTS REQUEST RECEIVED] /speak")
    try:
        body = request.get_json(force=True, silent=True) or {}
        text = (body.get("text") or "").strip()
        voice = body.get("voice", "en-US-AriaNeural")

        print(f"[TEXT RECEIVED] length={len(text)}")
        print(f"[VOICE SELECTED] {voice}")

        if not text:
            return jsonify({"error": "text is required"}), 400
        if len(text) < 5:
            return jsonify({"error": "text too short"}), 400
        if voice not in VALID_VOICES:
            print(f"[VOICE FALLBACK] '{voice}' not in valid set, using Aria")
            voice = "en-US-AriaNeural"

        # Truncate to safe length
        text = text[:2000]

        audio_b64 = asyncio.run(_generate_mp3(text, voice))

        print("[RESPONSE SENDING] /speak")
        return jsonify({"audioBase64": audio_b64})

    except Exception as e:
        print(f"[FULL ERROR STACK TRACE]\n{traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


@app.post("/preview")
def preview():
    print("[TTS REQUEST RECEIVED] /preview")
    try:
        body = request.get_json(force=True, silent=True) or {}
        voice = body.get("voice", "en-US-AriaNeural")

        print(f"[VOICE SELECTED] {voice}")

        if voice not in VALID_VOICES:
            print(f"[VOICE FALLBACK] '{voice}' not in valid set, using Aria")
            voice = "en-US-AriaNeural"

        # Return cached preview if available
        if voice in preview_cache:
            print(f"[PREVIEW CACHE HIT] {voice}")
            return jsonify({"audioBase64": preview_cache[voice]})

        text = PREVIEW_TEXTS[voice]
        print(f"[TEXT RECEIVED] preview text for {voice}: '{text}'")

        audio_b64 = asyncio.run(_generate_mp3(text, voice))

        preview_cache[voice] = audio_b64
        print(f"[PREVIEW CACHED] {voice}")

        print("[RESPONSE SENDING] /preview")
        return jsonify({"audioBase64": audio_b64})

    except Exception as e:
        print(f"[FULL ERROR STACK TRACE]\n{traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500


@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "eden-tts"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"[TTS SERVER START] Listening on port {port}")
    app.run(host="0.0.0.0", port=port, debug=False)

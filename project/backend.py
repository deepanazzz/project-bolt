import os
import uuid
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from elevenlabs import VoiceSettings
from elevenlabs.client import ElevenLabs

load_dotenv()

ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY")
if not ELEVENLABS_API_KEY:
    raise ValueError("ELEVENLABS_API_KEY environment variable is not set")

elevenlabs_client = ElevenLabs(api_key=ELEVENLABS_API_KEY)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TextToSpeechRequest(BaseModel):
    text: str
    voice_id: str
    stability: float = 0.5
    similarity_boost: float = 0.75
    speed: float = 1.0

@app.get("/api/voices")
async def get_voices():
    try:
        voices = elevenlabs_client.voices.get_all()
        voice_list = []
        for voice in voices.voices:
            voice_list.append({
                "voice_id": voice.voice_id,
                "name": voice.name,
                "category": voice.category,
                "labels": {
                    "language": voice.labels.get("language") if voice.labels else None,
                    "accent": voice.labels.get("accent") if voice.labels else None,
                    "description": voice.labels.get("description") if voice.labels else None,
                    "age": voice.labels.get("age") if voice.labels else None,
                    "gender": voice.labels.get("gender") if voice.labels else None,
                }
            })
        return {"voices": voice_list}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch voices: {str(e)}")

@app.post("/api/text-to-speech")
async def text_to_speech(request: TextToSpeechRequest):
    try:
        if not request.text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")

        response = elevenlabs_client.text_to_speech.convert(
            voice_id=request.voice_id,
            output_format="mp3_44100_128",
            text=request.text,
            model_id="eleven_turbo_v2_5",
            voice_settings=VoiceSettings(
                stability=request.stability,
                similarity_boost=request.similarity_boost,
                style=0.0,
                use_speaker_boost=True,
                speed=request.speed,
            ),
        )

        file_id = str(uuid.uuid4())
        save_file_path = f"temp_audio/{file_id}.mp3"

        os.makedirs("temp_audio", exist_ok=True)

        with open(save_file_path, "wb") as f:
            for chunk in response:
                if chunk:
                    f.write(chunk)

        return {
            "status": "success",
            "file_id": file_id,
            "message": "Audio generated successfully"
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate speech: {str(e)}")

@app.get("/api/download/{file_id}")
async def download_audio(file_id: str):
    try:
        file_path = f"temp_audio/{file_id}.mp3"

        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Audio file not found")

        return FileResponse(
            file_path,
            media_type="audio/mpeg",
            filename=f"speech-{file_id}.mp3"
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to download audio: {str(e)}")

@app.get("/api/stream/{file_id}")
async def stream_audio(file_id: str):
    try:
        file_path = f"temp_audio/{file_id}.mp3"

        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Audio file not found")

        def iterfile():
            with open(file_path, "rb") as f:
                yield from f

        return StreamingResponse(
            iterfile(),
            media_type="audio/mpeg",
            headers={"Content-Disposition": f"inline; filename=speech-{file_id}.mp3"}
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to stream audio: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

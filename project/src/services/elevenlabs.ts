export interface Voice {
  voice_id: string;
  name: string;
  category: string;
  labels: {
    language?: string;
    accent?: string;
    description?: string;
    age?: string;
    gender?: string;
  };
}

export interface TTSOptions {
  text: string;
  voiceId: string;
  stability?: number;
  similarityBoost?: number;
  speed?: number;
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

export async function getVoices(): Promise<Voice[]> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/voices`);
    if (!response.ok) {
      throw new Error(`Failed to fetch voices: ${response.statusText}`);
    }
    const data = await response.json();
    return data.voices || getDefaultVoices();
  } catch (error) {
    console.error('Error fetching voices:', error);
    return getDefaultVoices();
  }
}

function getDefaultVoices(): Voice[] {
  return [
    {
      voice_id: 'EXAVITQu4vr4xnSDxMaL',
      name: 'Bella',
      category: 'premade',
      labels: {
        language: 'English',
        accent: 'American',
        gender: 'Female',
        age: 'Young',
      },
    },
    {
      voice_id: 'ErXwobaYiN019PkySvjV',
      name: 'Antoni',
      category: 'premade',
      labels: {
        language: 'English',
        accent: 'American',
        gender: 'Male',
        age: 'Young',
      },
    },
    {
      voice_id: 'VR6AewLTigWG4xSOukaG',
      name: 'Arnold',
      category: 'premade',
      labels: {
        language: 'English',
        accent: 'American',
        gender: 'Male',
        age: 'Middle Aged',
      },
    },
    {
      voice_id: 'pNInz6obpgDQGcFmaJgB',
      name: 'Adam',
      category: 'premade',
      labels: {
        language: 'English',
        accent: 'American',
        gender: 'Male',
        age: 'Middle Aged',
      },
    },
    {
      voice_id: 'ThT5KcBeYPX3keUQqHPh',
      name: 'Dorothy',
      category: 'premade',
      labels: {
        language: 'English',
        accent: 'British',
        gender: 'Female',
        age: 'Young',
      },
    },
  ];
}

export async function textToSpeech(options: TTSOptions): Promise<{ fileId: string; blob: Blob }> {
  const { text, voiceId, stability = 0.5, similarityBoost = 0.75, speed = 1.0 } = options;

  try {
    const response = await fetch(`${BACKEND_URL}/api/text-to-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        voice_id: voiceId,
        stability,
        similarity_boost: similarityBoost,
        speed,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to generate speech: ${error}`);
    }

    const data = await response.json();
    const fileId = data.file_id;

    const audioResponse = await fetch(`${BACKEND_URL}/api/stream/${fileId}`);
    if (!audioResponse.ok) {
      throw new Error('Failed to fetch generated audio');
    }

    const blob = await audioResponse.blob();
    return { fileId, blob };
  } catch (error) {
    console.error('Error generating speech:', error);
    throw error;
  }
}

export function downloadAudio(blob: Blob, filename: string = 'speech.mp3') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

import { useState, useEffect } from 'react';
import { Volume2, Download, Loader2, Settings2 } from 'lucide-react';
import { getVoices, textToSpeech, downloadAudio, Voice } from './services/elevenlabs';
import VoiceSelector from './components/VoiceSelector';
import VoiceControls from './components/VoiceControls';

function App() {
  const [text, setText] = useState('');
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [stability, setStability] = useState(0.5);
  const [similarityBoost, setSimilarityBoost] = useState(0.75);
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    loadVoices();
  }, []);

  const loadVoices = async () => {
    const fetchedVoices = await getVoices();
    setVoices(fetchedVoices);
    if (fetchedVoices.length > 0) {
      setSelectedVoice(fetchedVoices[0].voice_id);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('Please enter some text to convert');
      return;
    }

    if (!selectedVoice) {
      setError('Please select a voice');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    try {
      const result = await textToSpeech({
        text,
        voiceId: selectedVoice,
        stability,
        similarityBoost,
      });

      setAudioBlob(result.blob);
      const url = URL.createObjectURL(result.blob);
      setAudioUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate speech');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (audioBlob) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      downloadAudio(audioBlob, `speech-${timestamp}.mp3`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-2xl">
              <Volume2 className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Text-to-Speech Converter
          </h1>
          <p className="text-gray-600">
            Transform your text into natural-sounding speech with AI-powered voices
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 md:p-8 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter Your Text
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or paste your text here... No word limit!"
              className="w-full h-48 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
              disabled={isGenerating}
            />
            <div className="flex justify-between items-center mt-2">
              <p className="text-sm text-gray-500">
                {text.length} characters • {text.trim().split(/\s+/).filter(Boolean).length} words
              </p>
            </div>
          </div>

          <VoiceSelector
            voices={voices}
            selectedVoice={selectedVoice}
            onVoiceChange={setSelectedVoice}
          />

          <div className="border-t pt-6">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
            >
              <Settings2 className="w-4 h-4" />
              Advanced Settings
            </button>
            {showAdvanced && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <VoiceControls
                  stability={stability}
                  similarityBoost={similarityBoost}
                  onStabilityChange={setStability}
                  onSimilarityBoostChange={setSimilarityBoost}
                />
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !text.trim() || !selectedVoice}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Volume2 className="w-5 h-5" />
                  Generate Voice
                </>
              )}
            </button>

            <button
              onClick={handleDownload}
              disabled={!audioBlob}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Download className="w-5 h-5" />
              Download MP3
            </button>
          </div>

          {audioUrl && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900 mb-3">Preview Generated Audio:</p>
              <audio
                src={audioUrl}
                controls
                className="w-full"
                style={{
                  height: '40px',
                }}
              />
            </div>
          )}
        </div>

        <div className="mt-8 p-6 bg-white rounded-xl shadow-sm border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">How to Use Your API Key</h2>
          <div className="space-y-3 text-sm text-gray-700">
            <div className="flex gap-2">
              <span className="font-semibold text-blue-600 min-w-[24px]">1.</span>
              <p>Get your ElevenLabs API key from <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">elevenlabs.io</a></p>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold text-blue-600 min-w-[24px]">2.</span>
              <p>Open the <code className="px-2 py-1 bg-gray-100 rounded text-xs">.env</code> file in your project root</p>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold text-blue-600 min-w-[24px]">3.</span>
              <p>Replace the dummy key in <code className="px-2 py-1 bg-gray-100 rounded text-xs">VITE_ELEVENLABS_API_KEY</code> with your actual API key</p>
            </div>
            <div className="flex gap-2">
              <span className="font-semibold text-blue-600 min-w-[24px]">4.</span>
              <p>Restart your development server for changes to take effect</p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-800">
              <strong>Note:</strong> The application is set up with a dummy API key. Once you replace it with your real key, all features will work seamlessly.
            </p>
          </div>
        </div>

        <footer className="mt-8 text-center text-sm text-gray-500">
          <p>Powered by ElevenLabs AI Voice Technology</p>
        </footer>
      </div>
    </div>
  );
}

export default App;

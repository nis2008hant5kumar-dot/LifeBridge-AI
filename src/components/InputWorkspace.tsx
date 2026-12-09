import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  SearchCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { DEMO_SCENARIOS, UI_COPY } from '../data/demoScenarios';
import type { HealthStatus, SupportedLanguage } from '../types/lifebridge';
import { detectImmediateDangerClientSide } from '../utils/clientSafety';

export type InputTab = 'text' | 'image' | 'document' | 'voice';

interface InputWorkspaceProps {
  language: SupportedLanguage;
  health: HealthStatus | null;
  isDashboardHero: boolean;
  isAnalyzing: boolean;
  processingStepIndex: number;
  errorMessage: string | null;
  enableExternalVerification: boolean;
  onToggleExternalVerification: (enabled: boolean) => void;
  onSubmitText: (text: string, inputType: 'text' | 'voice') => void;
  onSubmitFile: (file: File, inputType: 'image' | 'document') => void;
}

const PROCESSING_STEPS = [
  'Validating input and safety indicators',
  'Extracting readable content securely',
  'Generating structured plain-language analysis with Gemini',
  'Cross-checking source evidence and gating action safety',
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'text/plain'];

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function InputWorkspace({
  language,
  health,
  isDashboardHero,
  isAnalyzing,
  processingStepIndex,
  errorMessage,
  enableExternalVerification,
  onToggleExternalVerification,
  onSubmitText,
  onSubmitFile,
}: InputWorkspaceProps) {
  const copy = UI_COPY[language];
  const [activeTab, setActiveTab] = useState<InputTab>('text');
  const [textInput, setTextInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<File | null>(null);

  const [voiceSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionConstructor()));
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [imagePreviewUrl]);

  const activeText = activeTab === 'voice' ? voiceTranscript : textInput;
  const immediateDangerDetected = detectImmediateDangerClientSide(activeText);

  const handleLoadScenario = (scenarioText: string) => {
    setActiveTab('text');
    setTextInput(scenarioText);
    setLocalError(null);
  };

  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    setLocalError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setLocalError('Unsupported image format. Please upload a PNG, JPEG, or WEBP image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError('Image exceeds the 10 MB size limit.');
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setSelectedImage(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const handleDocSelect = (e: ChangeEvent<HTMLInputElement>) => {
    setLocalError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const isTxtByExt = file.name.toLowerCase().endsWith('.txt');
    const isPdfByExt = file.name.toLowerCase().endsWith('.pdf');
    if (!ALLOWED_DOC_TYPES.includes(file.type) && !isTxtByExt && !isPdfByExt) {
      setLocalError('Unsupported document format. Please upload a PDF or TXT file.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setLocalError('Document exceeds the 10 MB size limit.');
      return;
    }
    setSelectedDoc(file);
  };

  const toggleRecording = () => {
    setLocalError(null);
    const SpeechRec = getSpeechRecognitionConstructor();
    if (!SpeechRec) return;

    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-US';
      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setVoiceTranscript(combined.trim());
      };
      rec.onerror = () => {
        setLocalError('Voice transcription encountered a microphone or browser permission error.');
        setIsRecording(false);
      };
      rec.onend = () => {
        setIsRecording(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setLocalError('Unable to start browser speech recognition.');
      setIsRecording(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (activeTab === 'text') {
      const trimmed = textInput.trim();
      if (trimmed.length < 10) {
        setLocalError('Please enter at least 10 characters so LifeBridge AI has enough context to analyze.');
        return;
      }
      if (trimmed.length > 25000) {
        setLocalError('Input exceeds the 25,000-character limit.');
        return;
      }
      onSubmitText(trimmed, 'text');
      return;
    }

    if (activeTab === 'voice') {
      const trimmed = voiceTranscript.trim();
      if (trimmed.length < 10) {
        setLocalError('Please record or enter at least 10 characters of spoken text to analyze.');
        return;
      }
      onSubmitText(trimmed, 'voice');
      return;
    }

    if (activeTab === 'image') {
      if (!selectedImage) {
        setLocalError('Please select an image file (PNG, JPEG, or WEBP) before analyzing.');
        return;
      }
      onSubmitFile(selectedImage, 'image');
      return;
    }

    if (activeTab === 'document') {
      if (!selectedDoc) {
        setLocalError('Please select a PDF or TXT document before analyzing.');
        return;
      }
      onSubmitFile(selectedDoc, 'document');
    }
  };

  const displayedError = localError || errorMessage;

  return (
    <div className="space-y-8">
      {isDashboardHero && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-wide text-sky-700 dark:text-sky-400">
              {copy.brand} · {copy.tagline}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance] sm:text-4xl dark:text-white">
              {copy.headline}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {copy.subheading}
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {copy.supporting}
            </p>
          </div>
        </section>
      )}

      {immediateDangerDetected && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-950 dark:border-red-800 dark:bg-red-950/60 dark:text-red-100"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">
                Immediate safety warning: Potential life-safety emergency indicators detected
              </p>
              <p>
                If someone is in immediate danger, contact your local emergency services right away. Do not wait for AI analysis or external verification before seeking help.
              </p>
              <p className="text-xs text-red-800 dark:text-red-300">{copy.disclaimer}</p>
            </div>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Submit Information for Analysis & Verification
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Uploads and pasted text are processed transiently and never saved on our servers.
            </p>
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
            role="tablist"
            aria-label="Input mode"
          >
            {(
              [
                { id: 'text', label: 'Paste Text', icon: FileText },
                { id: 'image', label: 'Upload Image', icon: ImageIcon },
                { id: 'document', label: 'Upload Document', icon: Upload },
                { id: 'voice', label: 'Voice', icon: Mic },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setLocalError(null);
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {activeTab === 'text' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="source-text-input"
                  className="text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Message, notice, report, or instructions
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {textInput.length.toLocaleString()} / 25,000
                </span>
              </div>
              <textarea
                id="source-text-input"
                rows={8}
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  if (localError) setLocalError(null);
                }}
                placeholder="Paste a forwarded alert, college or government notice, clinic letter, or multi-step set of instructions..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
              />
              {textInput.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setTextInput('')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear text
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'image' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-950">
                <ImageIcon className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  Upload a photo or scan of a notice, letter, or form
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  PNG, JPEG, or WEBP · Maximum 10 MB · Validated by file signature on server
                </p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageSelect}
                  className="sr-only"
                  id="image-upload-input"
                />
                <label
                  htmlFor="image-upload-input"
                  className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Choose Image
                </label>
              </div>

              {selectedImage && imagePreviewUrl && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {selectedImage.name}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {selectedImage.type} · {(selectedImage.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedImage(null);
                        if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
                        setImagePreviewUrl(null);
                        if (imageInputRef.current) imageInputRef.current.value = '';
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                  <div className="mt-3 flex justify-center">
                    <img
                      src={imagePreviewUrl}
                      alt="Preview of uploaded notice or document"
                      className="max-h-72 rounded-md border border-slate-200 object-contain dark:border-slate-800"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'document' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-950">
                <FileText className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                  Upload a PDF or plain-text (.txt) document
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  PDF and UTF-8 TXT · Maximum 10 MB · Scanned PDFs automatically route to Gemini document vision
                </p>
                <input
                  ref={docInputRef}
                  type="file"
                  accept="application/pdf,text/plain,.pdf,.txt"
                  onChange={handleDocSelect}
                  className="sr-only"
                  id="doc-upload-input"
                />
                <label
                  htmlFor="doc-upload-input"
                  className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Choose Document
                </label>
              </div>

              {selectedDoc && (
                <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {selectedDoc.name}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {selectedDoc.type || 'document'} · {(selectedDoc.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDoc(null);
                      if (docInputRef.current) docInputRef.current.value = '';
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'voice' && (
            <div className="space-y-4">
              {!voiceSupported ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                  <div className="flex items-start gap-2.5">
                    <MicOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Voice input is unavailable in this browser</p>
                      <p className="mt-1 text-xs">
                        Your current browser does not expose the Web Speech Recognition API. Please use Paste Text, Upload Image, or Upload Document instead.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="text-sm">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        Dictate an announcement or spoken instructions
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Review and edit the transcript below before submitting for verification.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={toggleRecording}
                      className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isRecording
                          ? 'bg-red-600 text-white hover:bg-red-700'
                          : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400'
                      }`}
                    >
                      {isRecording ? (
                        <>
                          <MicOff className="h-4 w-4" aria-hidden="true" />
                          Stop Recording
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" aria-hidden="true" />
                          Start Dictation
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="voice-transcript-input"
                      className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      Editable Transcript
                    </label>
                    <textarea
                      id="voice-transcript-input"
                      rows={5}
                      value={voiceTranscript}
                      onChange={(e) => setVoiceTranscript(e.target.value)}
                      placeholder="Spoken text will appear here. You can edit any words before running analysis..."
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={enableExternalVerification}
                onChange={(e) => onToggleExternalVerification(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  Attempt external web verification when configured
                </span>
                <span className="block text-slate-500 dark:text-slate-400">
                  {health?.externalVerificationAvailable
                    ? 'Enabled on server via Google Search grounding; uncorroborated claims remain labeled unverified.'
                    : 'Currently disabled on server — claims will be compared strictly against your submitted source and marked "Not independently verified".'}
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing & Verifying...</span>
                </>
              ) : (
                <>
                  <SearchCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.primaryCta}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {displayedError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
          >
            {displayedError}
          </div>
        )}

        {isAnalyzing && (
          <div
            aria-live="polite"
            className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Processing pipeline
            </p>
            <ol className="mt-3 space-y-2">
              {PROCESSING_STEPS.map((label, idx) => {
                const done = idx < processingStepIndex;
                const active = idx === processingStepIndex;
                return (
                  <li key={label} className="flex items-center gap-2.5 text-xs">
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : active ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    ) : (
                      <span className="inline-block h-4 w-4 shrink-0 rounded-full border border-slate-300 dark:border-slate-700" aria-hidden="true" />
                    )}
                    <span
                      className={
                        active
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : done
                          ? 'text-slate-600 dark:text-slate-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Fictional Demo Scenarios
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Load realistic samples to test extraction and verification
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {DEMO_SCENARIOS.map((scenario) => (
            <div
              key={scenario.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  {scenario.badge}
                </p>
                <h3 className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {scenario.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {scenario.description}
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Expected: {scenario.expectedBehavior}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleLoadScenario(scenario.text)}
                className="mt-4 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load Demo Input
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

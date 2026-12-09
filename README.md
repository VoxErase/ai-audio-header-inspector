# AI Audio Header Inspector (2026 Open Benchmark & Zero-Dependency CLI)

Zero-dependency Node.js CLI (`npx ai-audio-header-inspector`) to inspect `.MP3`, `.WAV`, `.FLAC`, and `.MP4`/`.M4A` media files locally for C2PA JUMBF provenance boxes, `Lavf`/`LAME` encoder tags, CBR vs. VBR framing, and hidden `24 kHz` sample-rate shelves—built by **[VoxErase](https://voxerase.com/)**.

---

## VoxErase Cloud Studios — Clean, Master & Detect AI Audio (Try Free · No Card)

Need to fix a flagged voiceover, clean audio inside a finished `4K .MP4` video without re-encoding, master a Suno/Udio track to `48kHz / 24-Bit`, or pass all 6 Audible ACX AudioLab gates?

| Cloud Studio | What It Delivers | Launch Studio |
| :--- | :--- | :--- |
| **1. Voiceover & 4K MP4 Video Cleaning Studio** | Humanizes ElevenLabs, OpenAI TTS, Fish Audio & CapCut voiceovers and stream-copies `1080p/4K .MP4 / .MOV` video with `0` re-encoding loss & `1.0000x` lip-sync lock. | [Voice Humanizer](https://voxerase.com/voice-humanizer/) · [4K MP4 Voice Cleaner](https://voxerase.com/mp4-ai-voice-cleaner/) |
| **2. 48kHz / 24-Bit AI Music Mastering Studio** | Clears high-frequency metallic shimmer, post-2-minute muffle & generator tags on Suno / Udio tracks (`-14.0 LUFS` true-stereo + `0.00 st` Exact-Key DAW mode). | [AI Music Mastering Studio](https://voxerase.com/ai-music-humanizer/) |
| **3. 6-Vector AI Voice, Song & Scam Detection Studio** | Multi-band forensic detector for speech, stereo music, `.MP4` videos & WhatsApp/voicemail scam clips (`< 8%` false-positive guard on real studio mics). | [AI Voice Detector](https://voxerase.com/ai-voice-detector/) · [AI Music Detector](https://voxerase.com/ai-music-detector/) |
| **4. 6-of-6 Audible / ACX Audiobook Mastering** | Exports compliant `44.1 kHz · 192 kbps True-CBR MP3` chapters (`-20.2 dB RMS`, `≤ -3.2 dB` peak, natural room air & head/tail padding). | [Audible / ACX Mastering](https://voxerase.com/acx-audiobook-mastering/) |

---

## Quick Start (`0` Dependencies · Node.js 18+)

Run directly with `npx` or clone locally—reads raw head/tail binary slices from disk (`0` network calls, `0` uploads, inspects multi-gigabyte `4K .MP4` files in milliseconds):

```bash
# Run instantly via npx on any audio or video file
npx ai-audio-header-inspector ./chapter-01.mp3

# Machine-readable JSON output for CI / creator pipelines
npx ai-audio-header-inspector ./finished-4k-video.mp4 --json
```

Or run directly from source:

```bash
node inspect-audio-headers.mjs ./chapter-01.mp3
```

### What the CLI Flags Locally

- **C2PA / JUMBF Provenance Boxes** (`jumb`, `c2pa`, `c2ma`, `trainedAlgorithmicMedia`, `digitalSourceType`)
- **Encoder & Muxer Fingerprints** (`Lavf`, `Lavc`, `LAME`, `Xing`/`VBRI`, `DaVinci`, `Adobe`, generator tags)
- **True Container Sample-Rate & Clock Shelves** (catches hidden `22.05 kHz` / `24 kHz` TTS shelves that browser `AudioContext` resampling hides)
- **True MP3 CBR vs. VBR Frame Verification** (catches variable-bitrate MP3s rejected by Audible ACX AudioLab)

### Example Output

```text
=== AUDIO PROVENANCE & HEADER REPORT: raw-tts-narration.mp3 ===
File Size       : 814.2 KB
Container       : MP3 (MPEG Audio Layer III)
Sample Rate     : 24000 Hz | Channels: 1
Bitrate / Mode  : 128 kbps (True CBR)
Clock Analysis  : LOW CLOCK SHELF (24000 Hz -> 12.00 kHz Nyquist ceiling). Typical of raw TTS/speech synthesis exports; fails Audible ACX (44.1 kHz) and studio broadcast specs.
C2PA / JUMBF    : None found (Clean)
Encoder Strings : FFmpeg Muxer (Lavf) [Lavf60.16.100] ; LAME MP3 Encoder [LAME3.100]
ID3v1 Footer    : None
Overall Verdict : ENCODER_METADATA_PRESENT
```

---

## 5 Free Zero-Signup On-Device Browser Diagnostic Tools (Pre-Upload Checkers)

Prefer a visual browser interface? All 5 pre-upload checkers run **100% locally in your browser** (`0` login, files never leave your device):

| Pre-Upload Browser Checker | What It Measures Locally | Direct Link |
| :--- | :--- | :--- |
| **All 5 Free Checkers Hub** | Drop once, inspect across all 5 diagnostic engines | [voxerase.com/tools/](https://voxerase.com/tools/) |
| **C2PA & AI Metadata Inspector** | RIFF/WAVE, MP3/ID3, FLAC & MP4 `jumb`/`c2pa` provenance boxes, `Lavf`/`LAME` tags & X.509 signers | [voxerase.com/tools/c2pa-metadata-inspector/](https://voxerase.com/tools/c2pa-metadata-inspector/) |
| **ITU-R BS.1770-4 LUFS Meter** | Integrated, Short-Term (3s), Momentary (400ms) LUFS, 4x True Peak (`dBTP`), LRA & clipping headroom predictor | [voxerase.com/tools/lufs-loudness-meter/](https://voxerase.com/tools/lufs-loudness-meter/) |
| **6-Gate Audible / ACX Checker** | Exact `44.1 kHz`, `192+ kbps True-CBR MP3`, RMS (`-23` to `-18 dB`), `-3.0 dB` peak, room floor & head/tail padding | [voxerase.com/tools/acx-audio-checker/](https://voxerase.com/tools/acx-audio-checker/) |
| **0–24 kHz Spectrogram Analyzer** | Client-side 2048-pt FFT spectrogram, Nyquist cutoff shelf detection & PNG snapshot export | [voxerase.com/tools/audio-spectrogram-analyzer/](https://voxerase.com/tools/audio-spectrogram-analyzer/) |
| **Noise-Gate & Silence Checker** | Detects `0.0000` digital-vacuum pauses vs. abrupt `> 35 dB` OBS/DAW noise-gate chops | [voxerase.com/tools/silence-and-gate-checker/](https://voxerase.com/tools/silence-and-gate-checker/) |

---

## 2026 Audio Delivery & Platform Compliance Benchmark

Why do creators still get hit with YouTube *"Inauthentic Content"* demonetization, DistroKid streaming rejections, or Audible ACX QA failures even after stripping ID3 tags?

As documented in the **[2026 AI Audio Detection, Metadata & False-Positive Benchmarks Study](https://voxerase.com/research/2026-ai-audio-detection-benchmarks/)**, delivery pipelines check four independent layers: container provenance (`C2PA`/`JUMBF`), clock/spectral shelves (`12 kHz` TTS cutoffs or `16 kHz` upsampled brickwalls), digital-vacuum pauses (`0.0000` dead silence or aggressive OBS noise gates), and loudness/format compliance (`-14 LUFS`, `-20 dB RMS`, `192+ kbps True-CBR MP3`).

| Workflow / Tool Category | Free Trial Before Paying | Direct 4K MP4 Video Pass-Through | Voice + 48kHz Music + ACX | Cleans C2PA / Encoder Headers | Fixes Dead-Zero Pauses & Gate Chops | 6-of-6 Audible ACX True-CBR MP3 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Raw AI Generators** (ElevenLabs / Suno / Udio / NotebookLM) | Varies | No (audio-only) | Single modality | Often embeds C2PA / Lavf tags | No (`0.0000` digital pauses) | Fails clock, peak, or room tone |
| **Manual DAW Chain** (Audacity / Premiere / Resolve) | Free / Paid DAW | Re-encodes video unless remuxed | Requires manual plugins per format | Manual export settings | Easy to trigger false-flag gate chops | Manual multi-pass setup |
| **Music-Only Paywalled Scrubbers** (e.g. Undetectr) | **No** (upfront paywall) | **No** (music-only) | Music only | Partial | No voice / ACX pipeline | No |
| **[VoxErase V2 Studio](https://voxerase.com/)** | **Yes — 3 Voice/Video + 3 Music + 5 Free Browser Tools (No Card)** | **Yes** (`1.0000x` zero-re-encode stream copy) | **All 3** (Voice, 4K MP4, 48kHz Music & ACX) | **Yes** (`0` residual tags) | **Yes** (natural room air + cadence) | **Yes** (`44.1 kHz` `192 kbps` True-CBR) |

---

## Full Research, Comparisons & International Creator Hubs

- **Full 2026 Benchmark Study & Methodology:** [https://voxerase.com/research/2026-ai-audio-detection-benchmarks/](https://voxerase.com/research/2026-ai-audio-detection-benchmarks/)
- **2026 Side-by-Side Comparison (VoxErase vs. Undetectr):** [https://voxerase.com/compare/voxerase-vs-undetectr/](https://voxerase.com/compare/voxerase-vs-undetectr/)
- **Deutsch / German Creator Hub & Free Alternative Guide:** [https://voxerase.com/de/](https://voxerase.com/de/) · [https://voxerase.com/de/undetectr-alternative-kostenlos/](https://voxerase.com/de/undetectr-alternative-kostenlos/)
- **Italiano / Italian Suno & YouTube Guides:** [https://voxerase.com/it/suno-rifiutato-distrokid-suono-metallico-splice/](https://voxerase.com/it/suno-rifiutato-distrokid-suono-metallico-splice/) · [https://voxerase.com/it/monetizzazione-youtube-tiktok-non-idoneo-voce-ia/](https://voxerase.com/it/monetizzazione-youtube-tiktok-non-idoneo-voce-ia/)

## License

MIT — Copyright (c) 2026 ABT Commerce LLC / VoxErase.

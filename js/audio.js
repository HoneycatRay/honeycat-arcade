/**
 * Honeycat Arcade
 * Web Audio Engine
 *
 * 使用瀏覽器原生 Web Audio API 合成離線平台音效：
 * - playClick()
 * - playScore()
 * - playNewBest()
 * - playGameOver()
 * - playPause()
 *
 * 支援靜音切換與音量設定，並透過 MiniArcadeStorage 持久化。
 * 首次使用者互動時延遲初始化並 resume AudioContext；
 * 在不支援 Web Audio API 或受限環境下安全降級且不產生 console error。
 */

window.MiniArcadeAudio = (() => {
    const MUTED_SETTING_KEY = "miniArcade_audioMuted";
    const VOLUME_SETTING_KEY = "miniArcade_audioVolume";
    const DEFAULT_VOLUME = 0.7;
    const MIN_GAIN = 0.0001;
    const UNLOCK_EVENTS = [
        "pointerdown",
        "keydown",
        "touchstart",
        "click"
    ];

    let audioContext = null;
    let masterGain = null;
    let isUnsupported = false;
    let unlockListenersAttached = false;

    function getStorage() {
        return window.MiniArcadeStorage || null;
    }

    function readSetting(key) {
        const storage = getStorage();

        if (!storage || typeof storage.getSetting !== "function") {
            return null;
        }

        try {
            return storage.getSetting(key);
        } catch (error) {
            return null;
        }
    }

    function writeSetting(key, value) {
        const storage = getStorage();

        if (!storage || typeof storage.setSetting !== "function") {
            return false;
        }

        try {
            return storage.setSetting(key, value);
        } catch (error) {
            return false;
        }
    }

    function clampVolume(value, fallbackValue) {
        const numeric = Number(value);

        if (!Number.isFinite(numeric)) {
            return fallbackValue;
        }

        return Math.min(1, Math.max(0, numeric));
    }

    function loadInitialMuted() {
        return readSetting(MUTED_SETTING_KEY) === "true";
    }

    function loadInitialVolume() {
        const raw = readSetting(VOLUME_SETTING_KEY);

        if (raw === null || raw === "") {
            return DEFAULT_VOLUME;
        }

        return clampVolume(raw, DEFAULT_VOLUME);
    }

    let muted = loadInitialMuted();
    let volume = loadInitialVolume();

    function getAudioContextClass() {
        return (
            window.AudioContext ||
            window.webkitAudioContext ||
            null
        );
    }

    function isSupported() {
        return (
            !isUnsupported &&
            typeof getAudioContextClass() === "function"
        );
    }

    function syncMasterGain() {
        if (!audioContext || !masterGain) {
            return;
        }

        try {
            const targetGain = muted ? 0 : volume;
            const now = audioContext.currentTime;

            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setValueAtTime(targetGain, now);
        } catch (error) {
            // 在受限或已關閉的 AudioContext 環境中安全忽略
        }
    }

    function detachUnlockListeners() {
        if (!unlockListenersAttached) {
            return;
        }

        unlockListenersAttached = false;

        UNLOCK_EVENTS.forEach(eventName => {
            window.removeEventListener(
                eventName,
                handleFirstUserInteraction,
                true
            );
        });
    }

    function attachUnlockListeners() {
        if (unlockListenersAttached || !isSupported()) {
            return;
        }

        unlockListenersAttached = true;

        UNLOCK_EVENTS.forEach(eventName => {
            window.addEventListener(
                eventName,
                handleFirstUserInteraction,
                { capture: true, passive: true }
            );
        });
    }

    function ensureContext() {
        if (isUnsupported) {
            return null;
        }

        if (audioContext) {
            if (audioContext.state === "closed") {
                audioContext = null;
                masterGain = null;
            } else {
                return audioContext;
            }
        }

        const AudioContextClass = getAudioContextClass();

        if (typeof AudioContextClass !== "function") {
            isUnsupported = true;
            detachUnlockListeners();
            return null;
        }

        try {
            audioContext = new AudioContextClass();
            masterGain = audioContext.createGain();
            masterGain.connect(audioContext.destination);
            syncMasterGain();
            return audioContext;
        } catch (error) {
            isUnsupported = true;
            audioContext = null;
            masterGain = null;
            detachUnlockListeners();
            return null;
        }
    }

    function resumeContext(context) {
        if (!context || context.state !== "suspended") {
            if (context && context.state === "running") {
                detachUnlockListeners();
            }
            return;
        }

        if (typeof context.resume !== "function") {
            return;
        }

        try {
            const resumeResult = context.resume();

            if (
                resumeResult &&
                typeof resumeResult.then === "function"
            ) {
                resumeResult.then(
                    () => {
                        if (
                            audioContext &&
                            audioContext.state === "running"
                        ) {
                            detachUnlockListeners();
                        }
                    },
                    () => {
                        // 靜默處理瀏覽器自動播放限制
                    }
                );
            }
        } catch (error) {
            // 在受限環境中安全降級
        }
    }

    function handleFirstUserInteraction() {
        const context = ensureContext();

        if (!context) {
            return;
        }

        resumeContext(context);
    }

    function preparePlayback() {
        if (muted || volume <= 0) {
            return null;
        }

        const context = ensureContext();

        if (!context) {
            return null;
        }

        resumeContext(context);
        return context;
    }

    function scheduleTone(context, options) {
        if (!context || !masterGain) {
            return;
        }

        const {
            type = "sine",
            frequency = 440,
            endFrequency = null,
            startOffset = 0,
            duration = 0.08,
            attack = 0.008,
            peakGain = 0.14
        } = options;

        try {
            const now = context.currentTime + Math.max(0, startOffset);
            const safeDuration = Math.max(0.015, duration);
            const safeAttack = Math.min(attack, safeDuration * 0.45);
            const endTime = now + safeDuration;

            const oscillator = context.createOscillator();
            const noteGain = context.createGain();

            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, now);

            if (
                typeof endFrequency === "number" &&
                Number.isFinite(endFrequency) &&
                endFrequency > 0
            ) {
                oscillator.frequency.exponentialRampToValueAtTime(
                    endFrequency,
                    endTime
                );
            }

            noteGain.gain.setValueAtTime(MIN_GAIN, now);
            noteGain.gain.linearRampToValueAtTime(
                Math.max(MIN_GAIN, peakGain),
                now + safeAttack
            );
            noteGain.gain.exponentialRampToValueAtTime(
                MIN_GAIN,
                endTime
            );

            oscillator.connect(noteGain);
            noteGain.connect(masterGain);

            oscillator.onended = () => {
                try {
                    oscillator.disconnect();
                    noteGain.disconnect();
                } catch (error) {
                    // 忽略重複斷開連線
                }
            };

            oscillator.start(now);
            oscillator.stop(endTime + 0.01);
        } catch (error) {
            // 在不完整或受限的 Web Audio 實作中安全降級
        }
    }

    /**
     * 輕快克制的按鈕點擊回饋音
     */
    function playClick() {
        const context = preparePlayback();

        if (!context) {
            return;
        }

        scheduleTone(context, {
            type: "sine",
            frequency: 660,
            endFrequency: 500,
            duration: 0.042,
            attack: 0.005,
            peakGain: 0.12
        });
    }

    /**
     * 得分提示音（明亮上行雙音）
     */
    function playScore() {
        const context = preparePlayback();

        if (!context) {
            return;
        }

        scheduleTone(context, {
            type: "triangle",
            frequency: 587.33,
            startOffset: 0,
            duration: 0.085,
            attack: 0.006,
            peakGain: 0.14
        });

        scheduleTone(context, {
            type: "sine",
            frequency: 880,
            startOffset: 0.065,
            duration: 0.14,
            attack: 0.008,
            peakGain: 0.16
        });
    }

    /**
     * 破紀錄慶祝音（溫潤四音大調琶音）
     */
    function playNewBest() {
        const context = preparePlayback();

        if (!context) {
            return;
        }

        const notes = [
            { type: "triangle", frequency: 523.25, offset: 0, duration: 0.11, peakGain: 0.14 },
            { type: "triangle", frequency: 659.25, offset: 0.08, duration: 0.11, peakGain: 0.15 },
            { type: "triangle", frequency: 783.99, offset: 0.16, duration: 0.13, peakGain: 0.16 },
            { type: "sine", frequency: 1046.5, offset: 0.24, duration: 0.28, peakGain: 0.18 }
        ];

        notes.forEach(note => {
            scheduleTone(context, {
                type: note.type,
                frequency: note.frequency,
                startOffset: note.offset,
                duration: note.duration,
                attack: 0.008,
                peakGain: note.peakGain
            });
        });
    }

    /**
     * 遊戲結束音（柔和下行三音）
     */
    function playGameOver() {
        const context = preparePlayback();

        if (!context) {
            return;
        }

        scheduleTone(context, {
            type: "triangle",
            frequency: 329.63,
            startOffset: 0,
            duration: 0.14,
            attack: 0.01,
            peakGain: 0.14
        });

        scheduleTone(context, {
            type: "triangle",
            frequency: 261.63,
            startOffset: 0.12,
            duration: 0.15,
            attack: 0.01,
            peakGain: 0.13
        });

        scheduleTone(context, {
            type: "sine",
            frequency: 220,
            endFrequency: 196,
            startOffset: 0.25,
            duration: 0.26,
            attack: 0.012,
            peakGain: 0.12
        });
    }

    /**
     * 暫停 / 繼續切換提示音
     */
    function playPause() {
        const context = preparePlayback();

        if (!context) {
            return;
        }

        scheduleTone(context, {
            type: "sine",
            frequency: 392,
            startOffset: 0,
            duration: 0.07,
            attack: 0.006,
            peakGain: 0.12
        });

        scheduleTone(context, {
            type: "sine",
            frequency: 293.66,
            startOffset: 0.065,
            duration: 0.095,
            attack: 0.008,
            peakGain: 0.11
        });
    }

    function isMuted() {
        return muted;
    }

    function setMuted(nextMuted) {
        muted = Boolean(nextMuted);
        writeSetting(MUTED_SETTING_KEY, muted ? "true" : "false");
        syncMasterGain();
        return muted;
    }

    function toggleMute() {
        return setMuted(!muted);
    }

    function getVolume() {
        return volume;
    }

    function setVolume(nextVolume) {
        volume = clampVolume(nextVolume, volume);
        writeSetting(VOLUME_SETTING_KEY, String(volume));
        syncMasterGain();
        return volume;
    }

    function reloadFromStorage() {
        muted = loadInitialMuted();
        volume = loadInitialVolume();
        syncMasterGain();
        return { muted, volume };
    }

    attachUnlockListeners();

    return {
        playClick,
        playScore,
        playNewBest,
        playGameOver,
        playPause,
        isMuted,
        setMuted,
        toggleMute,
        getVolume,
        setVolume,
        reloadFromStorage,
        isSupported
    };
})();

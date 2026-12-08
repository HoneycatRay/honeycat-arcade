/**
 * Honeycat Arcade
 * Local Achievements Manager
 *
 * 負責：
 * 1. 定義 10 項跨遊戲與單遊戲本地成就勳章
 * 2. 透過 MiniArcadeStorage 持久化解鎖進度且不重複解鎖
 * 3. 提供成就進度查詢與克制的 Toast 解鎖通知（尊重減少動態設定）
 */

window.MiniArcadeAchievements = (() => {
    const STORAGE_SETTING_KEY = "achievements";
    const TOAST_DURATION_MS = 3400;
    const TOAST_EXIT_DELAY_MS = 220;

    function getGamesList() {
        if (
            window.MiniArcadeManifest &&
            typeof window.MiniArcadeManifest.getAll === "function"
        ) {
            return window.MiniArcadeManifest.getAll();
        }

        return Object.values(window.MiniArcadeGames || {});
    }

    function collectPlatformMetrics(context = {}) {
        const storage = window.MiniArcadeStorage;
        const gamesList = getGamesList();
        const gameIds = gamesList
            .map(game => game && game.id)
            .filter(Boolean);

        let totalPlays = 0;
        let distinctPlayed = 0;
        let highestScoreAny = Number.isFinite(context.score) ? context.score : 0;

        gameIds.forEach(gameId => {
            const plays =
                storage && typeof storage.getPlayCount === "function"
                    ? storage.getPlayCount(gameId)
                    : 0;
            const best =
                storage && typeof storage.getBestScore === "function"
                    ? storage.getBestScore(gameId)
                    : 0;
            const history =
                storage && typeof storage.getHistory === "function"
                    ? storage.getHistory(gameId)
                    : [];

            totalPlays += plays;

            if (plays > 0 || best > 0 || history.length > 0) {
                distinctPlayed++;
            }

            if (best > highestScoreAny) {
                highestScoreAny = best;
            }
        });

        const favoritesCount =
            storage && typeof storage.getFavorites === "function"
                ? storage.getFavorites().length
                : 0;

        const snakeBest =
            storage && typeof storage.getBestScore === "function"
                ? storage.getBestScore("snake")
                : 0;

        const game2048Best =
            storage && typeof storage.getBestScore === "function"
                ? storage.getBestScore("2048")
                : 0;

        const dailyProgress =
            window.MiniArcadeDailyChallenge &&
            typeof window.MiniArcadeDailyChallenge.getProgress === "function"
                ? window.MiniArcadeDailyChallenge.getProgress()
                : { completedCount: 0, bestStreak: 0, currentStreak: 0 };

        return {
            totalGames: Math.max(gameIds.length, 7),
            totalPlays,
            distinctPlayed,
            highestScoreAny,
            favoritesCount,
            snakeBest,
            game2048Best,
            dailyCompletedCount: dailyProgress.completedCount || 0,
            dailyBestStreak: Math.max(
                dailyProgress.bestStreak || 0,
                dailyProgress.currentStreak || 0
            )
        };
    }

    const DEFINITIONS = [
        {
            id: "first-game",
            icon: "🎮",
            titleKey: "achievements.item.firstGame.title",
            descKey: "achievements.item.firstGame.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.totalPlays, 1),
                target: 1
            })
        },
        {
            id: "explorer-3",
            icon: "🧭",
            titleKey: "achievements.item.explorer3.title",
            descKey: "achievements.item.explorer3.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.distinctPlayed, 3),
                target: 3
            })
        },
        {
            id: "all-rounder",
            icon: "🌟",
            titleKey: "achievements.item.allRounder.title",
            descKey: "achievements.item.allRounder.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.distinctPlayed, metrics.totalGames),
                target: metrics.totalGames
            })
        },
        {
            id: "dedicated-10",
            icon: "🔥",
            titleKey: "achievements.item.dedicated10.title",
            descKey: "achievements.item.dedicated10.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.totalPlays, 10),
                target: 10
            })
        },
        {
            id: "curator",
            icon: "⭐",
            titleKey: "achievements.item.curator.title",
            descKey: "achievements.item.curator.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.favoritesCount, 3),
                target: 3
            })
        },
        {
            id: "score-hunter",
            icon: "💯",
            titleKey: "achievements.item.scoreHunter.title",
            descKey: "achievements.item.scoreHunter.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.highestScoreAny, 100),
                target: 100
            })
        },
        {
            id: "snake-master",
            icon: "🐍",
            titleKey: "achievements.item.snakeMaster.title",
            descKey: "achievements.item.snakeMaster.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.snakeBest, 150),
                target: 150
            })
        },
        {
            id: "puzzle-2048",
            icon: "🧩",
            titleKey: "achievements.item.puzzle2048.title",
            descKey: "achievements.item.puzzle2048.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.game2048Best, 2048),
                target: 2048
            })
        },
        {
            id: "daily-hero",
            icon: "📅",
            titleKey: "achievements.item.dailyHero.title",
            descKey: "achievements.item.dailyHero.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.dailyCompletedCount, 1),
                target: 1
            })
        },
        {
            id: "streak-3",
            icon: "🏆",
            titleKey: "achievements.item.streak3.title",
            descKey: "achievements.item.streak3.desc",
            getProgress: metrics => ({
                current: Math.min(metrics.dailyBestStreak, 3),
                target: 3
            })
        }
    ];

    const VALID_IDS = new Set(DEFINITIONS.map(def => def.id));
    const listeners = new Set();

    let unlockedMap = loadUnlockedMap();
    let toastQueue = [];
    let isShowingToast = false;
    let toastRafId = null;
    let toastHideTimer = null;
    let toastClearTimer = null;

    function loadUnlockedMap() {
        const storage = window.MiniArcadeStorage;

        if (!storage || typeof storage.getSetting !== "function") {
            return {};
        }

        const raw = storage.getSetting(STORAGE_SETTING_KEY);

        if (!raw) {
            return {};
        }

        try {
            const parsed = JSON.parse(raw);

            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return {};
            }

            const source =
                parsed.unlocked &&
                typeof parsed.unlocked === "object" &&
                !Array.isArray(parsed.unlocked)
                    ? parsed.unlocked
                    : parsed;

            const result = {};

            Object.keys(source).forEach(id => {
                if (VALID_IDS.has(id) && typeof source[id] === "string") {
                    result[id] = source[id];
                }
            });

            return result;
        } catch {
            return {};
        }
    }

    function persistUnlockedMap() {
        const storage = window.MiniArcadeStorage;

        if (!storage || typeof storage.setSetting !== "function") {
            return false;
        }

        return storage.setSetting(
            STORAGE_SETTING_KEY,
            JSON.stringify({ unlocked: unlockedMap })
        );
    }

    function translate(key, params) {
        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.t === "function"
        ) {
            return window.MiniArcadeI18n.t(key, params);
        }

        return key;
    }

    function isReducedMotionActive() {
        return Boolean(
            document.documentElement.dataset.reducedMotion === "true" ||
            (
                window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
                document.documentElement.dataset.reducedMotion !== "false"
            )
        );
    }

    function clearToastTimers() {
        if (toastRafId !== null) {
            window.cancelAnimationFrame(toastRafId);
            toastRafId = null;
        }

        if (toastHideTimer !== null) {
            window.clearTimeout(toastHideTimer);
            toastHideTimer = null;
        }

        if (toastClearTimer !== null) {
            window.clearTimeout(toastClearTimer);
            toastClearTimer = null;
        }
    }

    function hideToastImmediately() {
        clearToastTimers();
        toastQueue = [];
        isShowingToast = false;

        const toast = document.getElementById("achievementToast");

        if (toast) {
            toast.classList.remove("is-visible", "is-leaving");
            toast.hidden = true;
        }
    }

    function showNextToast() {
        const toast = document.getElementById("achievementToast");
        const iconEl = document.getElementById("achievementToastIcon");
        const labelEl = document.getElementById("achievementToastLabel");
        const titleEl = document.getElementById("achievementToastTitle");

        if (!toast || !titleEl || toastQueue.length === 0) {
            isShowingToast = false;
            return;
        }

        isShowingToast = true;
        const item = toastQueue.shift();

        if (iconEl) {
            iconEl.textContent = item.icon;
        }

        if (labelEl) {
            labelEl.textContent = translate("achievements.toast.unlocked");
        }

        titleEl.textContent = translate(item.titleKey);

        toast.classList.remove("is-leaving");
        toast.hidden = false;

        if (isReducedMotionActive()) {
            toast.classList.add("is-visible");
            toastHideTimer = window.setTimeout(() => {
                toastHideTimer = null;
                toast.classList.remove("is-visible");
                toast.hidden = true;
                showNextToast();
            }, TOAST_DURATION_MS);
            return;
        }

        toastRafId = window.requestAnimationFrame(() => {
            toastRafId = null;
            toast.classList.add("is-visible");
        });

        toastHideTimer = window.setTimeout(() => {
            toastHideTimer = null;
            toast.classList.remove("is-visible");
            toast.classList.add("is-leaving");

            toastClearTimer = window.setTimeout(() => {
                toastClearTimer = null;
                toast.classList.remove("is-leaving");
                toast.hidden = true;
                showNextToast();
            }, TOAST_EXIT_DELAY_MS);
        }, TOAST_DURATION_MS);
    }

    function enqueueToast(definition) {
        toastQueue.push(definition);

        if (!isShowingToast) {
            showNextToast();
        }
    }

    function notifyListeners(newlyUnlocked) {
        listeners.forEach(listener => {
            try {
                listener(newlyUnlocked);
            } catch (error) {
                console.warn("Honeycat Arcade：成就更新監聽器執行失敗。", error);
            }
        });
    }

    function evaluate(context = {}, options = {}) {
        const silent = Boolean(options && options.silent);
        const metrics = collectPlatformMetrics(context);
        const newlyUnlocked = [];
        const nowIso = new Date().toISOString();

        DEFINITIONS.forEach(def => {
            if (unlockedMap[def.id]) {
                return;
            }

            const progress = def.getProgress(metrics);

            if (progress.current >= progress.target) {
                unlockedMap[def.id] = nowIso;
                newlyUnlocked.push({
                    id: def.id,
                    icon: def.icon,
                    titleKey: def.titleKey,
                    descKey: def.descKey,
                    unlockedAt: nowIso
                });
            }
        });

        if (newlyUnlocked.length > 0) {
            persistUnlockedMap();

            if (!silent) {
                newlyUnlocked.forEach(enqueueToast);
            }

            notifyListeners(newlyUnlocked);
        }

        return newlyUnlocked;
    }

    function getAll() {
        const metrics = collectPlatformMetrics();

        return DEFINITIONS.map(def => {
            const progress = def.getProgress(metrics);
            const unlockedAt = unlockedMap[def.id] || null;
            const unlocked = Boolean(unlockedAt);

            return {
                id: def.id,
                icon: def.icon,
                titleKey: def.titleKey,
                descKey: def.descKey,
                title: translate(def.titleKey),
                description: translate(def.descKey),
                unlocked,
                unlockedAt,
                current: unlocked ? progress.target : progress.current,
                target: progress.target
            };
        });
    }

    function getSummary() {
        const items = getAll();
        const unlockedCount = items.filter(item => item.unlocked).length;

        return {
            total: items.length,
            unlocked: unlockedCount,
            percentage:
                items.length > 0
                    ? Math.round((unlockedCount / items.length) * 100)
                    : 0
        };
    }

    function reloadFromStorage() {
        hideToastImmediately();
        unlockedMap = loadUnlockedMap();
        notifyListeners([]);
        return getSummary();
    }

    function onChange(listener) {
        if (typeof listener !== "function") {
            return () => {};
        }

        listeners.add(listener);

        return () => {
            listeners.delete(listener);
        };
    }

    return {
        getAll,
        getSummary,
        evaluate,
        reloadFromStorage,
        hideToastImmediately,
        onChange
    };
})();

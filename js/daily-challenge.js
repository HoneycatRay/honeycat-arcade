/**
 * Honeycat Arcade
 * Daily Challenge Manager
 *
 * 負責：
 * 1. 依現地日期（YYYY-MM-DD）透過確定性雜湊選出每日挑戰遊戲與目標分數
 * 2. 紀錄每日完成狀態、連續完成天數（Streak）與歷史最佳連勝
 * 3. 透過 MiniArcadeStorage 持久化至版本化設定鍵
 */

window.MiniArcadeDailyChallenge = (() => {
    const STORAGE_SETTING_KEY = "dailyChallenge";
    const MAX_STORED_DATES = 90;

    const TARGET_TIERS_BY_GAME = {
        snake: [60, 100, 140],
        "2048": [512, 1024, 1536],
        minesweeper: [100, 150, 200],
        tetris: [300, 500, 800],
        "flappy-sky": [5, 8, 12],
        "drive-ahead": [3, 5, 7],
        "honey-cat-volleyball": [5, 7, 10]
    };

    const DEFAULT_TARGET_TIERS = [100, 150, 200];

    function getLocalDateKey(date = new Date()) {
        const d = date instanceof Date ? date : new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function parseLocalDateKey(dateKey) {
        if (typeof dateKey !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
            return null;
        }

        const [y, m, d] = dateKey.split("-").map(Number);
        const date = new Date(y, m - 1, d);

        if (
            date.getFullYear() !== y ||
            date.getMonth() !== m - 1 ||
            date.getDate() !== d
        ) {
            return null;
        }

        return date;
    }

    function getPreviousDateKey(dateKey) {
        const parsed = parseLocalDateKey(dateKey);

        if (!parsed) {
            return "";
        }

        parsed.setDate(parsed.getDate() - 1);
        return getLocalDateKey(parsed);
    }

    /**
     * FNV-1a 32-bit 確定性雜湊
     */
    function hashString(input) {
        let hash = 2166136261;

        for (let i = 0; i < input.length; i++) {
            hash ^= input.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }

        return hash >>> 0;
    }

    function getDefaultGamesList() {
        if (
            window.MiniArcadeManifest &&
            typeof window.MiniArcadeManifest.getAll === "function"
        ) {
            return window.MiniArcadeManifest.getAll();
        }

        return Object.values(window.MiniArcadeGames || {});
    }

    function normalizeCompletedDates(dates) {
        if (!Array.isArray(dates)) {
            return [];
        }

        const unique = new Set();

        dates.forEach(item => {
            if (parseLocalDateKey(item)) {
                unique.add(item);
            }
        });

        return Array.from(unique)
            .sort()
            .slice(-MAX_STORED_DATES);
    }

    function computeCurrentStreak(completedDates, referenceDateKey) {
        if (!Array.isArray(completedDates) || completedDates.length === 0) {
            return 0;
        }

        const completedSet = new Set(completedDates);
        let cursor = referenceDateKey;

        if (!completedSet.has(cursor)) {
            cursor = getPreviousDateKey(referenceDateKey);
            if (!cursor || !completedSet.has(cursor)) {
                return 0;
            }
        }

        let streak = 0;

        while (cursor && completedSet.has(cursor)) {
            streak++;
            cursor = getPreviousDateKey(cursor);
        }

        return streak;
    }

    function computeMaxStreakFromDates(completedDates) {
        if (!Array.isArray(completedDates) || completedDates.length === 0) {
            return 0;
        }

        const completedSet = new Set(completedDates);
        let maxStreak = 0;

        completedDates.forEach(dateKey => {
            const prev = getPreviousDateKey(dateKey);
            if (prev && completedSet.has(prev)) {
                return;
            }

            let count = 1;
            let current = parseLocalDateKey(dateKey);

            while (current) {
                current.setDate(current.getDate() + 1);
                const nextKey = getLocalDateKey(current);
                if (!completedSet.has(nextKey)) {
                    break;
                }
                count++;
            }

            if (count > maxStreak) {
                maxStreak = count;
            }
        });

        return maxStreak;
    }

    function loadState() {
        const storage = window.MiniArcadeStorage;
        const empty = {
            completedDates: [],
            bestStreak: 0
        };

        if (!storage || typeof storage.getSetting !== "function") {
            return empty;
        }

        const raw = storage.getSetting(STORAGE_SETTING_KEY);

        if (!raw) {
            return empty;
        }

        try {
            const parsed = JSON.parse(raw);

            if (!parsed || typeof parsed !== "object") {
                return empty;
            }

            const completedDates = normalizeCompletedDates(
                parsed.completedDates
            );
            const computedBest = computeMaxStreakFromDates(completedDates);
            const savedBest =
                typeof parsed.bestStreak === "number" &&
                Number.isFinite(parsed.bestStreak) &&
                parsed.bestStreak >= 0
                    ? Math.floor(parsed.bestStreak)
                    : 0;

            return {
                completedDates,
                bestStreak: Math.max(savedBest, computedBest)
            };
        } catch {
            return empty;
        }
    }

    let state = loadState();

    function persistState() {
        const storage = window.MiniArcadeStorage;

        if (!storage || typeof storage.setSetting !== "function") {
            return false;
        }

        return storage.setSetting(
            STORAGE_SETTING_KEY,
            JSON.stringify({
                completedDates: state.completedDates,
                bestStreak: state.bestStreak
            })
        );
    }

    function getChallengeForDate(date = new Date(), gamesList = null) {
        const dateKey =
            typeof date === "string" && parseLocalDateKey(date)
                ? date
                : getLocalDateKey(date);
        const candidates = (
            Array.isArray(gamesList) && gamesList.length > 0
                ? gamesList
                : getDefaultGamesList()
        )
            .filter(game => game && typeof game.id === "string" && game.id)
            .slice()
            .sort((a, b) => a.id.localeCompare(b.id));

        if (candidates.length === 0) {
            return null;
        }

        const gameHash = hashString(`honeycat-daily-game:${dateKey}`);
        const game = candidates[gameHash % candidates.length];
        const tiers =
            TARGET_TIERS_BY_GAME[game.id] || DEFAULT_TARGET_TIERS;
        const tierHash = hashString(`honeycat-daily-tier:${dateKey}:${game.id}`);
        const targetScore = tiers[tierHash % tiers.length];

        return {
            dateKey,
            gameId: game.id,
            gameName: game.name || game.id,
            gameIcon: game.icon || "🎮",
            targetScore,
            completed: state.completedDates.includes(dateKey)
        };
    }

    function getTodayChallenge(gamesList = null) {
        return getChallengeForDate(new Date(), gamesList);
    }

    function getProgress(referenceDate = new Date()) {
        const todayKey =
            typeof referenceDate === "string" && parseLocalDateKey(referenceDate)
                ? referenceDate
                : getLocalDateKey(referenceDate);
        const currentStreak = computeCurrentStreak(
            state.completedDates,
            todayKey
        );
        const bestStreak = Math.max(state.bestStreak, currentStreak);

        return {
            todayKey,
            completedToday: state.completedDates.includes(todayKey),
            completedCount: state.completedDates.length,
            currentStreak,
            bestStreak,
            completedDates: state.completedDates.slice()
        };
    }

    function recordScore(gameId, score, options = {}) {
        const numericScore = Number(score);

        if (
            typeof gameId !== "string" ||
            !Number.isFinite(numericScore) ||
            numericScore < 0
        ) {
            return {
                matched: false,
                newlyCompleted: false,
                challenge: null,
                progress: getProgress()
            };
        }

        const refDate = options.date || new Date();
        const challenge = getChallengeForDate(refDate, options.gamesList);

        if (!challenge || challenge.gameId !== gameId) {
            return {
                matched: false,
                newlyCompleted: false,
                challenge,
                progress: getProgress(refDate)
            };
        }

        if (numericScore < challenge.targetScore) {
            return {
                matched: true,
                newlyCompleted: false,
                challenge,
                progress: getProgress(refDate)
            };
        }

        const alreadyCompleted = state.completedDates.includes(
            challenge.dateKey
        );

        if (!alreadyCompleted) {
            state.completedDates = normalizeCompletedDates([
                ...state.completedDates,
                challenge.dateKey
            ]);
            const nextStreak = computeCurrentStreak(
                state.completedDates,
                challenge.dateKey
            );
            state.bestStreak = Math.max(state.bestStreak, nextStreak);
            persistState();
        }

        const updatedChallenge = Object.assign({}, challenge, {
            completed: true
        });

        return {
            matched: true,
            newlyCompleted: !alreadyCompleted,
            challenge: updatedChallenge,
            progress: getProgress(refDate)
        };
    }

    function reloadFromStorage() {
        state = loadState();
        return getProgress();
    }

    return {
        getLocalDateKey,
        getChallengeForDate,
        getTodayChallenge,
        getProgress,
        recordScore,
        reloadFromStorage
    };
})();

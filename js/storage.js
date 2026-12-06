/**
 * Honeycat Arcade
 * Storage Manager
 *
 * 負責：
 * 1. 儲存各遊戲最高分
 * 2. 儲存遊戲歷史紀錄
 * 3. 取得最高分
 * 4. 取得歷史紀錄
 *
 * 使用 localStorage，因此完全離線可用。
 */

window.MiniArcadeStorage = (() => {
    const STORAGE_PREFIX = "hc-arcade:v1:";
    const SETTING_PREFIX = `${STORAGE_PREFIX}setting:`;
    const FAVORITES_KEY = `${STORAGE_PREFIX}library:favorites`;

    const LEGACY_PREFIX = "miniArcade_";
    const LEGACY_BEST_PREFIX = `${LEGACY_PREFIX}best_`;
    const LEGACY_HISTORY_PREFIX = `${LEGACY_PREFIX}history_`;
    const LEGACY_DATA_PREFIX = `${LEGACY_PREFIX}data_`;
    const LEGACY_LAST_PLAYED_PREFIX = `${LEGACY_PREFIX}lastPlayed_`;
    const LEGACY_SORT_DIRECTION_PREFIX =
        `${LEGACY_PREFIX}gameSortDirection_`;
    const LEGACY_FAVORITES_KEY = `${LEGACY_PREFIX}favorites`;
    const SORT_DIRECTION_SETTING_PREFIX = "sortDirection:";

    const LEGACY_SETTING_MAP = {
        theme: `${LEGACY_PREFIX}theme`,
        sortMode: `${LEGACY_PREFIX}gameSortMode`
    };

    const LEGACY_TO_CANONICAL_SETTING_MAP = {
        [`${LEGACY_PREFIX}theme`]: "theme",
        [`${LEGACY_PREFIX}gameSortMode`]: "sortMode"
    };

    // 最多保留多少筆歷史紀錄
    const MAX_HISTORY = 20;

    const volatileStorage = new Map();
    let hasWarnedStorageUnavailable = false;

    function warnStorageUnavailable(error) {
        if (hasWarnedStorageUnavailable) {
            return;
        }

        hasWarnedStorageUnavailable = true;

        console.warn(
            "Honeycat Arcade：瀏覽器儲存空間無法使用，資料只會保留在目前工作階段。",
            error
        );
    }

    function getRawValue(key) {
        if (volatileStorage.has(key)) {
            return volatileStorage.get(key);
        }

        try {
            return localStorage.getItem(key);
        } catch (error) {
            warnStorageUnavailable(error);
            return null;
        }
    }

    function setRawValue(key, value) {
        try {
            localStorage.setItem(key, value);
            volatileStorage.delete(key);
            return true;
        } catch (error) {
            warnStorageUnavailable(error);
            volatileStorage.set(key, value);
            return false;
        }
    }

    function removeRawValue(key) {
        volatileStorage.set(key, null);

        try {
            localStorage.removeItem(key);
        } catch (error) {
            warnStorageUnavailable(error);
            return false;
        }

        volatileStorage.delete(key);
        return true;
    }

    function getGameStatsKey(gameId) {
        return `${STORAGE_PREFIX}game:${gameId}:stats`;
    }

    function getGameLastPlayedKey(gameId) {
        return `${STORAGE_PREFIX}game:${gameId}:lastPlayed`;
    }

    function isManagedStorageKey(key) {
        return (
            typeof key === "string" &&
            (
                key.startsWith(STORAGE_PREFIX) ||
                key.startsWith(LEGACY_PREFIX)
            )
        );
    }

    function resolveSettingKeys(name) {
        const rawName = String(name);
        const canonicalName = rawName.startsWith(SETTING_PREFIX)
            ? rawName.slice(SETTING_PREFIX.length)
            : rawName;

        if (
            Object.prototype.hasOwnProperty.call(
                LEGACY_TO_CANONICAL_SETTING_MAP,
                canonicalName
            )
        ) {
            const semanticName =
                LEGACY_TO_CANONICAL_SETTING_MAP[canonicalName];

            return {
                key: `${SETTING_PREFIX}${semanticName}`,
                legacyKey: canonicalName
            };
        }

        if (
            Object.prototype.hasOwnProperty.call(
                LEGACY_SETTING_MAP,
                canonicalName
            )
        ) {
            return {
                key: `${SETTING_PREFIX}${canonicalName}`,
                legacyKey: LEGACY_SETTING_MAP[canonicalName]
            };
        }

        if (canonicalName.startsWith(SORT_DIRECTION_SETTING_PREFIX)) {
            const mode = canonicalName.slice(
                SORT_DIRECTION_SETTING_PREFIX.length
            );

            return {
                key: `${SETTING_PREFIX}${SORT_DIRECTION_SETTING_PREFIX}${mode}`,
                legacyKey: `${LEGACY_SORT_DIRECTION_PREFIX}${mode}`
            };
        }

        if (canonicalName.startsWith(LEGACY_SORT_DIRECTION_PREFIX)) {
            const mode = canonicalName.slice(
                LEGACY_SORT_DIRECTION_PREFIX.length
            );

            return {
                key: `${SETTING_PREFIX}${SORT_DIRECTION_SETTING_PREFIX}${mode}`,
                legacyKey: canonicalName
            };
        }

        if (canonicalName.startsWith(LEGACY_PREFIX)) {
            const semanticName = canonicalName.slice(LEGACY_PREFIX.length);

            return {
                key: `${SETTING_PREFIX}${semanticName}`,
                legacyKey: canonicalName
            };
        }

        return {
            key: `${SETTING_PREFIX}${canonicalName}`,
            legacyKey: `${LEGACY_PREFIX}${canonicalName}`
        };
    }

    function sanitizeHistoryEntries(entries) {
        return entries.filter(entry =>
            entry &&
            typeof entry === "object" &&
            Number.isFinite(entry.score) &&
            typeof entry.date === "string"
        );
    }

    function parseHistory(raw) {
        if (raw === null) {
            return { hasData: false, history: [] };
        }

        try {
            const history = JSON.parse(raw);

            if (!Array.isArray(history)) {
                return { hasData: false, history: [] };
            }

            return {
                hasData: true,
                history: sanitizeHistoryEntries(history)
            };
        } catch (error) {
            console.warn(
                "Honeycat Arcade：無法解析遊戲歷史紀錄。",
                error
            );

            return { hasData: false, history: [] };
        }
    }

    function parseGameData(rawData, gameId) {
        if (rawData === null) {
            return null;
        }

        try {
            const data = JSON.parse(rawData);

            if (
                data &&
                typeof data === "object" &&
                Number.isFinite(data.bestScore) &&
                Array.isArray(data.history)
            ) {
                const history = sanitizeHistoryEntries(data.history);
                const rawPlayCount = data.playCount;
                const parsedPlayCount =
                    typeof rawPlayCount === "number" &&
                    Number.isFinite(rawPlayCount) &&
                    rawPlayCount >= 0
                        ? Math.floor(rawPlayCount)
                        : history.length;

                return {
                    bestScore: data.bestScore,
                    playCount: Math.max(parsedPlayCount, history.length),
                    history
                };
            }

            console.warn(
                `Honeycat Arcade：${gameId} 的遊戲資料格式無效，改讀取舊紀錄。`
            );
        } catch (error) {
            console.warn(
                `Honeycat Arcade：無法解析 ${gameId} 的遊戲資料，改讀取舊紀錄。`,
                error
            );
        }

        return null;
    }

    function readLegacyGameData(gameId) {
        const rawBest = getRawValue(`${LEGACY_BEST_PREFIX}${gameId}`);
        const parsedBest = Number(rawBest);
        const hasValidBest =
            rawBest !== null &&
            rawBest.trim() !== "" &&
            Number.isFinite(parsedBest);
        const bestScore = hasValidBest ? parsedBest : 0;

        const {
            hasData: hasValidHistory,
            history
        } = parseHistory(
            getRawValue(`${LEGACY_HISTORY_PREFIX}${gameId}`)
        );

        return {
            hasData: hasValidBest || hasValidHistory,
            data: {
                bestScore,
                playCount: history.length,
                history
            }
        };
    }

    function readGameData(gameId) {
        const statsKey = getGameStatsKey(gameId);
        const currentData = parseGameData(
            getRawValue(statsKey),
            gameId
        );

        if (currentData !== null) {
            return currentData;
        }

        const legacyData = parseGameData(
            getRawValue(`${LEGACY_DATA_PREFIX}${gameId}`),
            gameId
        );

        if (legacyData !== null) {
            setRawValue(statsKey, JSON.stringify(legacyData));
            return legacyData;
        }

        const legacySplitData = readLegacyGameData(gameId);

        if (legacySplitData.hasData) {
            setRawValue(statsKey, JSON.stringify(legacySplitData.data));
        }

        return legacySplitData.data;
    }

    function parseLastPlayed(raw) {
        if (raw === null || raw.trim() === "") {
            return null;
        }

        const timestamp = Number(raw);

        if (!Number.isFinite(timestamp) || timestamp <= 0) {
            return null;
        }

        return timestamp;
    }

    /**
     * 取得某個遊戲的最高分
     */
    function getBestScore(gameId) {
        return readGameData(gameId).bestScore;
    }

    /**
     * 取得某個遊戲的遊玩次數
     */
    function getPlayCount(gameId) {
        return readGameData(gameId).playCount;
    }

    /**
     * 儲存遊戲結果
     *
     * 回傳：
     * {
     *     isNewBest: 是否創下新高,
     *     bestScore: 目前最高分,
     *     playCount: 累計遊玩次數,
     *     history: 歷史紀錄,
     *     persisted: 是否已寫入瀏覽器儲存空間
     * }
     */
    function saveScore(gameId, score) {
        const currentData = readGameData(gameId);

        if (
            typeof score !== "number" ||
            !Number.isFinite(score) ||
            score < 0
        ) {
            console.warn(
                `Honeycat Arcade：忽略 ${gameId} 的無效分數。`,
                score
            );

            return {
                isNewBest: false,
                bestScore: currentData.bestScore,
                playCount: currentData.playCount,
                history: currentData.history,
                persisted: false
            };
        }

        const numericScore = score;
        const oldBest = currentData.bestScore;
        const isNewBest = numericScore > oldBest;

        // 新紀錄放在最前面
        const history = currentData.history;
        history.unshift({
            score: numericScore,
            date: new Date().toISOString()
        });

        // 只保留最近 MAX_HISTORY 筆
        const limitedHistory = history.slice(0, MAX_HISTORY);
        const bestScore = Math.max(oldBest, numericScore);
        const playCount = Math.max(
            currentData.playCount,
            limitedHistory.length
        );
        const persisted = setRawValue(
            getGameStatsKey(gameId),
            JSON.stringify({
                bestScore,
                playCount,
                history: limitedHistory
            })
        );

        return {
            isNewBest,
            bestScore,
            playCount,
            history: limitedHistory,
            persisted
        };
    }

    /**
     * 取得某個遊戲的歷史紀錄
     */
    function getHistory(gameId) {
        return readGameData(gameId).history;
    }

    function getLastPlayed(gameId) {
        const lastPlayedKey = getGameLastPlayedKey(gameId);
        const currentTimestamp = parseLastPlayed(
            getRawValue(lastPlayedKey)
        );

        if (currentTimestamp !== null) {
            return currentTimestamp;
        }

        const legacyTimestamp = parseLastPlayed(
            getRawValue(`${LEGACY_LAST_PLAYED_PREFIX}${gameId}`)
        );

        if (legacyTimestamp !== null) {
            setRawValue(lastPlayedKey, String(legacyTimestamp));
            return legacyTimestamp;
        }

        return 0;
    }

    function recordGamePlayed(gameId) {
        const currentData = readGameData(gameId);
        const nextPlayCount =
            Math.max(currentData.playCount, currentData.history.length) + 1;

        const statsPersisted = setRawValue(
            getGameStatsKey(gameId),
            JSON.stringify({
                bestScore: currentData.bestScore,
                playCount: nextPlayCount,
                history: currentData.history
            })
        );

        const lastPlayedPersisted = setRawValue(
            getGameLastPlayedKey(gameId),
            String(Date.now())
        );

        return statsPersisted && lastPlayedPersisted;
    }

    function getSetting(name) {
        const { key, legacyKey } = resolveSettingKeys(name);
        const currentValue = getRawValue(key);

        if (currentValue !== null) {
            return currentValue;
        }

        if (legacyKey && legacyKey !== key) {
            const legacyValue = getRawValue(legacyKey);

            if (legacyValue !== null) {
                setRawValue(key, legacyValue);
                return legacyValue;
            }
        }

        return null;
    }

    function setSetting(name, value) {
        const { key } = resolveSettingKeys(name);
        return setRawValue(key, String(value));
    }

    function normalizeFavoriteGameId(gameId) {
        if (typeof gameId !== "string") {
            return "";
        }

        return gameId.trim();
    }

    function parseFavorites(raw) {
        if (raw === null) {
            return { hasData: false, favorites: [] };
        }

        try {
            const parsed = JSON.parse(raw);

            if (!Array.isArray(parsed)) {
                console.warn(
                    "Honeycat Arcade：遊戲收藏清單格式無效。"
                );
                return { hasData: false, favorites: [] };
            }

            const deduped = [];
            const seen = new Set();

            parsed.forEach(entry => {
                const gameId = normalizeFavoriteGameId(entry);

                if (gameId && !seen.has(gameId)) {
                    seen.add(gameId);
                    deduped.push(gameId);
                }
            });

            return {
                hasData: true,
                favorites: deduped
            };
        } catch (error) {
            console.warn(
                "Honeycat Arcade：無法解析遊戲收藏清單。",
                error
            );

            return { hasData: false, favorites: [] };
        }
    }

    /**
     * 取得已收藏的遊戲 ID 清單
     */
    function getFavorites() {
        const current = parseFavorites(getRawValue(FAVORITES_KEY));

        if (current.hasData) {
            return current.favorites;
        }

        const legacy = parseFavorites(getRawValue(LEGACY_FAVORITES_KEY));

        if (legacy.hasData) {
            setRawValue(
                FAVORITES_KEY,
                JSON.stringify(legacy.favorites)
            );
            return legacy.favorites;
        }

        return [];
    }

    /**
     * 判斷指定遊戲是否已收藏
     */
    function isFavorite(gameId) {
        const normalizedId = normalizeFavoriteGameId(gameId);

        if (!normalizedId) {
            return false;
        }

        return getFavorites().includes(normalizedId);
    }

    /**
     * 切換指定遊戲的收藏狀態，並回傳切換後的收藏狀態
     */
    function toggleFavorite(gameId) {
        const normalizedId = normalizeFavoriteGameId(gameId);

        if (!normalizedId) {
            return false;
        }

        const favorites = getFavorites();
        const existingIndex = favorites.indexOf(normalizedId);
        let isNowFavorite = false;

        if (existingIndex === -1) {
            favorites.push(normalizedId);
            isNowFavorite = true;
        } else {
            favorites.splice(existingIndex, 1);
            isNowFavorite = false;
        }

        setRawValue(
            FAVORITES_KEY,
            JSON.stringify(favorites)
        );

        return isNowFavorite;
    }

    /**
     * 清除某個遊戲的資料
     *
     * 目前先保留 API，
     * 之後製作「重置紀錄」功能時可以直接使用。
     */
    function clearGameData(gameId) {
        removeRawValue(getGameStatsKey(gameId));
        removeRawValue(getGameLastPlayedKey(gameId));
        removeRawValue(`${LEGACY_BEST_PREFIX}${gameId}`);
        removeRawValue(`${LEGACY_HISTORY_PREFIX}${gameId}`);
        removeRawValue(`${LEGACY_DATA_PREFIX}${gameId}`);
        removeRawValue(`${LEGACY_LAST_PLAYED_PREFIX}${gameId}`);
    }

    /**
     * 清除所有 Honeycat Arcade 資料
     */
    function clearAllData() {
        const keysToRemove = new Set();

        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);

                if (isManagedStorageKey(key)) {
                    keysToRemove.add(key);
                }
            }
        } catch (error) {
            warnStorageUnavailable(error);
        }

        volatileStorage.forEach((value, key) => {
            if (isManagedStorageKey(key)) {
                keysToRemove.add(key);
            }
        });

        keysToRemove.forEach(removeRawValue);
    }

    return {
        getBestScore,
        getPlayCount,
        saveScore,
        getHistory,
        getLastPlayed,
        recordGamePlayed,
        getSetting,
        setSetting,
        getFavorites,
        isFavorite,
        toggleFavorite,
        clearGameData,
        clearAllData
    };
})();
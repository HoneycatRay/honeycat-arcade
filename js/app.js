/**
 * Honeycat Arcade
 * Application Core
 *
 * 平台核心：
 * - 遊戲清單
 * - 遊戲啟動 / 關閉
 * - Modal
 * - 分數
 * - 最高分
 * - 暫停
 * - 重新開始
 * - 主題
 * - 音效
 * - 全螢幕
 *
 * 注意：
 * app.js 不放任何特定遊戲的實作。
 */

(() => {

    /* =========================================
       Game Registry (Manifest + Lazy Modules)
       ========================================= */

    const gamesById = new Map();

    if (
        window.MiniArcadeManifest &&
        typeof window.MiniArcadeManifest.getAll === "function"
    ) {
        window.MiniArcadeManifest.getAll().forEach(entry => {
            if (entry && entry.id) {
                gamesById.set(entry.id, entry);
            }
        });
    }

    Object.values(window.MiniArcadeGames || {}).forEach(entry => {
        if (entry && entry.id && !gamesById.has(entry.id)) {
            gamesById.set(entry.id, entry);
        }
    });

    const games = Array.from(gamesById.values());

    /* =========================================
       DOM
       ========================================= */

    const gameGrid =
        document.getElementById("gameGrid");

    const gameCount =
        document.getElementById("gameCount");

    const continueGameButton =
        document.getElementById("continueGameButton");

    const randomGameButton =
        document.getElementById("randomGameButton");

    const gameSearchInput =
        document.getElementById("gameSearchInput");

    const clearGameSearchButton =
        document.getElementById("clearGameSearchButton");

    const categoryFilterBar =
        document.getElementById("categoryFilterBar");

    const libraryEmptyState =
        document.getElementById("libraryEmptyState");

    const libraryEmptyTitle =
        document.getElementById("libraryEmptyTitle");

    const libraryEmptyMessage =
        document.getElementById("libraryEmptyMessage");

    const resetLibraryFiltersButton =
        document.getElementById("resetLibraryFiltersButton");

    const gameSortButton =
        document.getElementById("gameSortButton");

    const gameSortValue =
        document.getElementById("gameSortValue");

    const gameSortMenu =
        document.getElementById("gameSortMenu");

    const gameSortOptions =
        Array.from(
            gameSortMenu.querySelectorAll(
                "[data-sort-mode]"
            )
        );

    const sortDirectionButton =
        document.getElementById("sortDirectionButton");

    const gameModal =
        document.getElementById("gameModal");

    const gameContainer =
        document.getElementById("gameContainer");

    const gameTitle =
        document.getElementById("gameTitle");

    const gameScore =
        document.getElementById("gameScore");

    const newBestBadge =
        document.getElementById("newBestBadge");

    const newBestCelebration =
        document.getElementById("newBestCelebration");

    const instructionsModal =
        document.getElementById("instructionsModal");

    const instructionsContent =
        document.getElementById("instructionsContent");

    const gameStatus =
        document.getElementById("gameStatus");

    const gameStatusMessage =
        document.getElementById("gameStatusMessage");

    const dismissGameStatusButton =
        document.getElementById("dismissGameStatusButton");

    const muteButton =
        document.getElementById("muteButton");

    const themeButton =
        document.getElementById("themeButton");

    const fullscreenButton =
        document.getElementById("fullscreenButton");

    const gameFullscreenButton =
        document.getElementById("gameFullscreenButton");

    const closeGameButton =
        document.getElementById("closeGameButton");

    const copyGameLinkButton =
        document.getElementById("copyGameLinkButton");

    const pauseButton =
        document.getElementById("pauseButton");

    const restartButton =
        document.getElementById("restartButton");

    const instructionsButton =
        document.getElementById("instructionsButton");

    const closeInstructionsButton =
        document.getElementById("closeInstructionsButton");

    const statsButton =
        document.getElementById("statsButton");

    const statsModal =
        document.getElementById("statsModal");

    const closeStatsButton =
        document.getElementById("closeStatsButton");

    const statsGameTabs =
        document.getElementById("statsGameTabs");

    const statsSummaryGrid =
        document.getElementById("statsSummaryGrid");

    const statsChartContainer =
        document.getElementById("statsChartContainer");

    const statsHistoryList =
        document.getElementById("statsHistoryList");

    const resetSingleGameButton =
        document.getElementById("resetSingleGameButton");

    const resetAllDataButton =
        document.getElementById("resetAllDataButton");

    const statsConfirmBox =
        document.getElementById("statsConfirmBox");

    const statsConfirmMessage =
        document.getElementById("statsConfirmMessage");

    const confirmResetButton =
        document.getElementById("confirmResetButton");

    const cancelResetButton =
        document.getElementById("cancelResetButton");

    const statsFeedback =
        document.getElementById("statsFeedback");

    const settingsButton =
        document.getElementById("settingsButton");

    const settingsModal =
        document.getElementById("settingsModal");

    const closeSettingsButton =
        document.getElementById("closeSettingsButton");

    const settingsThemeControl =
        document.getElementById("settingsThemeControl");

    const settingsReducedMotionToggle =
        document.getElementById("settingsReducedMotionToggle");

    const settingsSoundToggle =
        document.getElementById("settingsSoundToggle");

    const settingsVolumeSlider =
        document.getElementById("settingsVolumeSlider");

    const settingsVolumeValue =
        document.getElementById("settingsVolumeValue");

    const settingsAudioUnsupported =
        document.getElementById("settingsAudioUnsupported");

    const settingsLanguageControl =
        document.getElementById("settingsLanguageControl");

    const exportBackupButton =
        document.getElementById("exportBackupButton");

    const importBackupButton =
        document.getElementById("importBackupButton");

    const importBackupInput =
        document.getElementById("importBackupInput");

    const settingsBackupFeedback =
        document.getElementById("settingsBackupFeedback");

    const openStatsFromSettingsButton =
        document.getElementById("openStatsFromSettingsButton");

    const achievementsButton =
        document.getElementById("achievementsButton");

    const achievementsModal =
        document.getElementById("achievementsModal");

    const closeAchievementsButton =
        document.getElementById("closeAchievementsButton");

    const achievementsSummaryText =
        document.getElementById("achievementsSummaryText");

    const achievementsProgressBar =
        document.getElementById("achievementsProgressBar");

    const achievementsProgressFill =
        document.getElementById("achievementsProgressFill");

    const achievementsList =
        document.getElementById("achievementsList");

    const dailyChallengeSection =
        document.getElementById("dailyChallengeSection");

    const dailyChallengeCard =
        document.getElementById("dailyChallengeCard");

    const dailyChallengeDate =
        document.getElementById("dailyChallengeDate");

    const dailyChallengeStatus =
        document.getElementById("dailyChallengeStatus");

    const dailyChallengeIcon =
        document.getElementById("dailyChallengeIcon");

    const dailyChallengeHeading =
        document.getElementById("dailyChallengeHeading");

    const dailyChallengeTarget =
        document.getElementById("dailyChallengeTarget");

    const dailyChallengeStreak =
        document.getElementById("dailyChallengeStreak");

    const dailyChallengeBestStreak =
        document.getElementById("dailyChallengeBestStreak");

    const dailyChallengePlayButton =
        document.getElementById("dailyChallengePlayButton");

    function t(key, params) {
        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.t === "function"
        ) {
            return window.MiniArcadeI18n.t(key, params);
        }

        return key;
    }

    /* =========================================
       State
       ========================================= */

    let currentGame = null;

    let currentGameInstance = null;

    let currentScore = 0;

    const invalidActionThreshold = 3;
    const invalidActionWindow = 8000;
    const instructionHintDismissDelay = 3000;
    const newBestCelebrationDuration = 1400;
    const newBestParticleColors = [
        "#0071e3",
        "#f59e0b",
        "#34c759",
        "#af52de",
        "#ff9f0a",
        "#5ac8fa"
    ];
    const copyStatusDisplayDelay = 2400;
    const copyStatusFadeDelay = 200;
    let invalidActionCount = 0;
    let firstInvalidActionAt = 0;
    let hasShownInstructionHint = false;
    let instructionHintDismissTimer = null;
    let hasReportedValidActionForHint = false;
    let newBestCelebrationTimer = null;
    let copyStatusFadeTimer = null;
    let copyStatusHideTimer = null;
    let copyStatusRequestId = 0;
    let gameStatusSource = null;

    let currentGameIsOver = false;
    let pausedByInstructions = false;
    let autoPausedFallback = false;

    let selectedStatsGameId =
        games[0]?.id || null;
    let pendingStatsResetAction = null;
    let statsOpenedByKeyboard = false;
    let settingsOpenedByKeyboard = false;
    let achievementsOpenedByKeyboard = false;

    const THEME_SETTING = "theme";
    const REDUCED_MOTION_SETTING = "reducedMotion";
    const SORT_MODE_SETTING = "sortMode";
    const SORT_DIRECTION_SETTING_PREFIX = "sortDirection:";
    const SORT_MODES = ["recent", "name", "category"];
    const FILTER_ALL = "all";
    const FILTER_FAVORITES = "favorites";

    let themePreference = "system";
    let reducedMotionEnabled = false;

    let sortMode =
        MiniArcadeStorage.getSetting(SORT_MODE_SETTING);

    if (!SORT_MODES.includes(sortMode)) {
        sortMode = "recent";
    }

    let sortDirection = getSavedSortDirection(sortMode);
    let searchQuery = "";
    let activeFilter = FILTER_ALL;

    /* =========================================
       URL Deep Link & Embed Helpers
       ========================================= */

    function safeDecodeURIComponent(value) {
        if (typeof value !== "string") {
            return "";
        }

        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }

    function parseParamPairs(rawString) {
        const params = new Map();

        if (typeof rawString !== "string" || !rawString) {
            return params;
        }

        rawString
            .split(/[&?]/)
            .filter(Boolean)
            .forEach(part => {
                const eqIndex = part.indexOf("=");
                const rawKey = eqIndex >= 0 ? part.slice(0, eqIndex) : part;
                const rawValue = eqIndex >= 0 ? part.slice(eqIndex + 1) : "";
                const key = safeDecodeURIComponent(rawKey);
                const value = safeDecodeURIComponent(rawValue);

                if (key) {
                    params.set(key, value);
                }
            });

        return params;
    }

    function parseSearchParams(search = window.location.search) {
        if (typeof search !== "string" || !search) {
            return new Map();
        }

        const stripped = search.startsWith("?") ? search.slice(1) : search;
        return parseParamPairs(stripped);
    }

    function parseHashParams(hash = window.location.hash) {
        if (typeof hash !== "string" || !hash || hash === "#") {
            return new Map();
        }

        const stripped = hash.startsWith("#") ? hash.slice(1) : hash;
        return parseParamPairs(stripped);
    }

    function resolveUrlState() {
        const searchParams = parseSearchParams(window.location.search);
        const hashParams = parseHashParams(window.location.hash);

        const gameId =
            hashParams.get("game") ||
            searchParams.get("game") ||
            "";
        const embed =
            searchParams.get("embed") === "1" ||
            hashParams.get("embed") === "1";

        return {
            gameId,
            embed
        };
    }

    function findGameById(gameId) {
        if (typeof gameId !== "string" || !gameId) {
            return null;
        }

        return games.find(game => game && game.id === gameId) || null;
    }

    function isEmbedMode() {
        return document.body.classList.contains("embed-mode");
    }

    function buildRelativeUrl(searchString, hashString) {
        const pathname = window.location.pathname || "";
        return `${pathname}${searchString}${hashString}`;
    }

    function replaceUrlSafely(nextRelativeUrl) {
        if (typeof window.history?.replaceState !== "function") {
            return;
        }

        const currentRelativeUrl = buildRelativeUrl(
            window.location.search || "",
            window.location.hash || ""
        );

        if (nextRelativeUrl === currentRelativeUrl) {
            return;
        }

        try {
            window.history.replaceState(null, "", nextRelativeUrl);
        } catch {
            // 在受限環境或部分 file:// 情境下安全忽略 history.replaceState 例外
        }
    }

    function buildHashWithoutGame(rawHash) {
        if (!rawHash || rawHash === "#") {
            return "";
        }

        const stripped = rawHash.slice(1);
        const hadLeadingQuestion = stripped.startsWith("?");
        const body = hadLeadingQuestion ? stripped.slice(1) : stripped;
        const parts = body.split("&").filter(Boolean);
        const remaining = [];
        let removedGame = false;

        parts.forEach(part => {
            const eqIndex = part.indexOf("=");
            const rawKey = eqIndex >= 0 ? part.slice(0, eqIndex) : part;
            const decodedKey = safeDecodeURIComponent(rawKey);

            if (decodedKey === "game") {
                removedGame = true;
                return;
            }

            remaining.push(part);
        });

        if (!removedGame) {
            return rawHash;
        }

        if (remaining.length === 0) {
            return "";
        }

        return `#${hadLeadingQuestion ? "?" : ""}${remaining.join("&")}`;
    }

    function syncUrlForGame(game) {
        if (!game || !game.id) {
            return;
        }

        try {
            const params = new URLSearchParams(window.location.search);
            params.delete("game");

            if (isEmbedMode() && params.get("embed") !== "1") {
                params.set("embed", "1");
            }

            const nextQuery = params.toString();
            const nextSearch = nextQuery ? `?${nextQuery}` : "";
            const nextHash = `#game=${encodeURIComponent(game.id)}`;

            replaceUrlSafely(buildRelativeUrl(nextSearch, nextHash));
        } catch {
            // 無法組合 URL 時安全忽略
        }
    }

    function clearGameFromUrl() {
        try {
            const params = new URLSearchParams(window.location.search);
            params.delete("game");

            const nextQuery = params.toString();
            const nextSearch = nextQuery ? `?${nextQuery}` : "";
            const nextHash = buildHashWithoutGame(window.location.hash);

            replaceUrlSafely(buildRelativeUrl(nextSearch, nextHash));
        } catch {
            // 無法組合 URL 時安全忽略
        }
    }

    function buildGameShareUrl(gameId) {
        const hash = `#game=${encodeURIComponent(gameId)}`;
        const { origin, pathname, href } = window.location;

        if (origin && origin !== "null") {
            return `${origin}${pathname}${hash}`;
        }

        if (href) {
            try {
                const parsed = new URL(href);
                parsed.search = "";
                parsed.hash = hash;
                return parsed.toString();
            } catch {
                const baseHref = href.split(/[?#]/)[0];
                return `${baseHref}${hash}`;
            }
        }

        return `${pathname || ""}${hash}`;
    }

    function handleHashChange() {
        const hashParams = parseHashParams(window.location.hash);
        const hashGameId = hashParams.get("game") || "";

        if (hashGameId) {
            const targetGame = findGameById(hashGameId);

            if (
                targetGame &&
                (
                    !currentGame ||
                    currentGame.id !== targetGame.id ||
                    !gameModal.classList.contains("is-open")
                )
            ) {
                if (isInstructionsOpen()) {
                    instructionsModal.classList.add("hidden");
                    instructionsModal.classList.remove("is-open");
                    pausedByInstructions = false;
                }

                openGame(targetGame, { fromUrl: true });
            }

            return;
        }

        const rawHash = window.location.hash;
        const isHashEmpty = !rawHash || rawHash === "#";

        if (
            isHashEmpty &&
            !isEmbedMode() &&
            (currentGame || gameModal.classList.contains("is-open"))
        ) {
            closeGame({ fromUrl: true });
        }
    }

    /* =========================================
       Initialize
       ========================================= */

    function initializeApp() {
        const initialUrlState = resolveUrlState();

        if (initialUrlState.embed) {
            document.body.classList.add("embed-mode");
        }

        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.applyTranslations === "function"
        ) {
            window.MiniArcadeI18n.applyTranslations(document);
        }

        initializeReducedMotion();

        initializeTheme();

        initializeAudioControls();

        initializeLibraryFiltering();

        initializeGameSorting();

        renderHeroActions();

        renderDailyChallengeCard();

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.evaluate === "function"
        ) {
            window.MiniArcadeAchievements.evaluate({}, { silent: true });
        }

        renderGameLibrary();

        renderSettingsModal();

        initializeButtons();

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.onChange === "function"
        ) {
            window.MiniArcadeAchievements.onChange(() => {
                if (isAchievementsModalOpen()) {
                    renderAchievementsModal();
                }
            });
        }

        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.onChange === "function"
        ) {
            window.MiniArcadeI18n.onChange(() => {
                syncThemeButtonLabels();
                updateMuteButton();
                updateSortMenu();
                updateSortDirectionButton();
                renderCategoryFilterBar();
                renderHeroActions();
                renderDailyChallengeCard();
                renderGameLibrary();
                renderSettingsModal();

                if (currentGame) {
                    updateScore(currentScore);
                }

                if (isStatsModalOpen()) {
                    renderStatsModal();
                }

                if (isAchievementsModalOpen()) {
                    renderAchievementsModal();
                }
            });
        }

        window.addEventListener("hashchange", handleHashChange);

        if (initialUrlState.gameId) {
            const initialGame = findGameById(initialUrlState.gameId);

            if (initialGame) {
                openGame(initialGame, { fromUrl: true });
            }
        }

        registerServiceWorker();
    }

    /* =========================================
       Hero Quick Launch
       ========================================= */

    function getLastPlayedGame() {
        let latestGame = null;
        let latestTimestamp = 0;

        games.forEach(game => {
            const lastPlayed =
                MiniArcadeStorage.getLastPlayed(game.id);

            if (lastPlayed > latestTimestamp) {
                latestTimestamp = lastPlayed;
                latestGame = game;
            }
        });

        return latestTimestamp > 0 ? latestGame : null;
    }

    function renderHeroActions() {
        const lastPlayedGame = getLastPlayedGame();

        if (continueGameButton) {
            if (lastPlayedGame) {
                continueGameButton.hidden = false;
                continueGameButton.textContent = t("hero.continueGame", {
                    name: lastPlayedGame.name
                });
                continueGameButton.classList.add("primary-button");
                continueGameButton.classList.remove("secondary-button");
            } else {
                continueGameButton.hidden = true;
                continueGameButton.textContent = t("hero.continue");
                continueGameButton.classList.remove("primary-button");
                continueGameButton.classList.remove("secondary-button");
            }
        }

        if (randomGameButton) {
            randomGameButton.hidden = games.length === 0;
            randomGameButton.textContent = t("hero.random");
            randomGameButton.classList.toggle(
                "primary-button",
                !lastPlayedGame
            );
            randomGameButton.classList.toggle(
                "secondary-button",
                Boolean(lastPlayedGame)
            );
        }
    }

    /* =========================================
       Game Library
       ========================================= */

    function getFavoriteSet() {
        if (typeof MiniArcadeStorage.getFavorites !== "function") {
            return new Set();
        }

        return new Set(MiniArcadeStorage.getFavorites());
    }

    function getAvailableCategories() {
        const categories = new Set();

        games.forEach(game => {
            if (
                game &&
                typeof game.category === "string" &&
                game.category.trim() !== ""
            ) {
                categories.add(game.category.trim());
            }
        });

        return Array.from(categories);
    }

    function hasActiveLibraryFilters() {
        return (
            activeFilter !== FILTER_ALL ||
            searchQuery.trim() !== ""
        );
    }

    function matchesLibraryFilter(game, favoriteIds) {
        if (activeFilter === FILTER_ALL) {
            return true;
        }

        if (activeFilter === FILTER_FAVORITES) {
            return favoriteIds.has(game.id);
        }

        return (
            typeof game.category === "string" &&
            game.category.trim() === activeFilter
        );
    }

    function matchesSearchQuery(game, normalizedQuery) {
        if (!normalizedQuery) {
            return true;
        }

        const searchableParts = [
            game.name,
            game.description,
            game.category,
            game.id
        ];

        if (Array.isArray(game.tags)) {
            searchableParts.push(...game.tags);
        } else if (typeof game.tags === "string") {
            searchableParts.push(game.tags);
        }

        return searchableParts.some(
            part =>
                typeof part === "string" &&
                part.toLowerCase().includes(normalizedQuery)
        );
    }

    function renderGameLibrary() {

        const favoriteIds = getFavoriteSet();
        const filteredGames = getFilteredAndSortedGames(favoriteIds);

        gameGrid.innerHTML = "";

        gameCount.textContent = hasActiveLibraryFilters()
            ? t("library.countFiltered", {
                  shown: filteredGames.length,
                  total: games.length
              })
            : t("library.count", { count: games.length });

        updateLibraryEmptyState(filteredGames.length);

        filteredGames.forEach(game => {

            const card =
                createGameCard(
                    game,
                    favoriteIds.has(game.id)
                );

            gameGrid.appendChild(card);
        });
    }

    function getFilteredAndSortedGames(favoriteIds = getFavoriteSet()) {
        const normalizedQuery = searchQuery.trim().toLowerCase();

        return games
            .map((game, index) => ({
                game,
                index,
                isFavorite: favoriteIds.has(game.id),
                lastPlayed: MiniArcadeStorage.getLastPlayed(game.id)
            }))
            .filter(entry =>
                matchesLibraryFilter(entry.game, favoriteIds) &&
                matchesSearchQuery(entry.game, normalizedQuery)
            )
            .sort((first, second) => {
                if (first.isFavorite !== second.isFavorite) {
                    return second.isFavorite ? 1 : -1;
                }

                let comparison = 0;

                if (sortMode === "recent") {
                    comparison = first.lastPlayed - second.lastPlayed;
                } else {
                    const firstValue =
                        sortMode === "name"
                            ? first.game.name
                            : first.game.category;

                    const secondValue =
                        sortMode === "name"
                            ? second.game.name
                            : second.game.category;

                    comparison = firstValue.localeCompare(
                        secondValue,
                        undefined,
                        { sensitivity: "base" }
                    );
                }

                return comparison === 0
                    ? first.index - second.index
                    : comparison *
                        (sortDirection === "asc" ? 1 : -1);
            })
            .map(entry => entry.game);
    }

    function updateLibraryEmptyState(filteredCount) {
        if (!libraryEmptyState) {
            return;
        }

        const isEmpty = filteredCount === 0;
        gameGrid.hidden = isEmpty;
        libraryEmptyState.hidden = !isEmpty;

        if (!isEmpty) {
            return;
        }

        if (
            activeFilter === FILTER_FAVORITES &&
            searchQuery.trim() === ""
        ) {
            if (libraryEmptyTitle) {
                libraryEmptyTitle.textContent = t("library.emptyFavoritesTitle");
            }

            if (libraryEmptyMessage) {
                libraryEmptyMessage.textContent = t(
                    "library.emptyFavoritesMessage"
                );
            }
            return;
        }

        if (libraryEmptyTitle) {
            libraryEmptyTitle.textContent = t("library.emptyTitle");
        }

        if (libraryEmptyMessage) {
            libraryEmptyMessage.textContent = t("library.emptyMessage");
        }
    }

    function renderCategoryFilterBar() {
        if (!categoryFilterBar) {
            return;
        }

        categoryFilterBar.innerHTML = "";

        const filterItems = [
            { value: FILTER_ALL, label: t("library.filter.all") },
            {
                value: FILTER_FAVORITES,
                label: t("library.filter.favorites"),
                isFavorites: true
            },
            ...getAvailableCategories().map(category => ({
                value: category,
                label: category
            }))
        ];

        filterItems.forEach(item => {
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "filter-chip";
            chip.dataset.filter = item.value;

            if (item.isFavorites) {
                chip.innerHTML = `
                    <svg
                        class="filter-chip-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.9"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <polygon points="12 2.75 14.95 8.73 21.55 9.69 16.77 14.35 17.9 20.93 12 17.82 6.1 20.93 7.23 14.35 2.45 9.69 9.05 8.73 12 2.75" />
                    </svg>
                    <span></span>
                `;
                chip.querySelector("span").textContent = item.label;
            } else {
                chip.textContent = item.label;
            }

            categoryFilterBar.appendChild(chip);
        });

        updateCategoryFilterButtons();
    }

    function updateCategoryFilterButtons() {
        if (!categoryFilterBar) {
            return;
        }

        const chips = categoryFilterBar.querySelectorAll("[data-filter]");

        chips.forEach(chip => {
            const isActive = chip.dataset.filter === activeFilter;
            chip.classList.toggle("is-active", isActive);
            chip.setAttribute("aria-pressed", String(isActive));
        });
    }

    function clearGameSearch({ focusInput = false } = {}) {
        searchQuery = "";

        if (gameSearchInput) {
            gameSearchInput.value = "";
        }

        if (clearGameSearchButton) {
            clearGameSearchButton.hidden = true;
        }

        renderGameLibrary();

        if (focusInput && gameSearchInput) {
            gameSearchInput.focus();
        }
    }

    function resetLibraryFilters({ focusSearch = false } = {}) {
        searchQuery = "";
        activeFilter = FILTER_ALL;

        if (gameSearchInput) {
            gameSearchInput.value = "";
        }

        if (clearGameSearchButton) {
            clearGameSearchButton.hidden = true;
        }

        updateCategoryFilterButtons();
        renderGameLibrary();

        if (focusSearch && gameSearchInput) {
            gameSearchInput.focus();
        }
    }

    function initializeLibraryFiltering() {
        renderCategoryFilterBar();

        if (gameSearchInput) {
            searchQuery = gameSearchInput.value;

            if (clearGameSearchButton) {
                clearGameSearchButton.hidden =
                    gameSearchInput.value.length === 0;
            }
        }

        if (gameSearchInput) {
            gameSearchInput.addEventListener("input", () => {
                searchQuery = gameSearchInput.value;

                if (clearGameSearchButton) {
                    clearGameSearchButton.hidden =
                        gameSearchInput.value.length === 0;
                }

                renderGameLibrary();
            });

            gameSearchInput.addEventListener("keydown", event => {
                if (event.key !== "Escape") {
                    return;
                }

                if (gameSearchInput.value !== "") {
                    event.preventDefault();
                    playAudioEffect("playClick");
                    clearGameSearch({ focusInput: true });
                } else {
                    gameSearchInput.blur();
                }
            });
        }

        if (clearGameSearchButton) {
            clearGameSearchButton.addEventListener("click", () => {
                playAudioEffect("playClick");
                clearGameSearch({ focusInput: true });
            });
        }

        if (categoryFilterBar) {
            categoryFilterBar.addEventListener("click", event => {
                const chip = event.target.closest("[data-filter]");

                if (!chip) {
                    return;
                }

                const nextFilter = chip.dataset.filter;

                if (!nextFilter) {
                    return;
                }

                playAudioEffect("playClick");

                if (nextFilter !== activeFilter) {
                    activeFilter = nextFilter;
                    updateCategoryFilterButtons();
                    renderGameLibrary();
                }
            });
        }

        if (resetLibraryFiltersButton) {
            resetLibraryFiltersButton.addEventListener("click", event => {
                playAudioEffect("playClick");
                resetLibraryFilters({
                    focusSearch: event.detail === 0
                });
            });
        }
    }

    function focusFavoriteButtonAfterRender(gameId) {
        const favoriteButtons = Array.from(
            gameGrid.querySelectorAll(".game-favorite-button")
        );

        const matchingButton = favoriteButtons.find(
            button => button.dataset.favoriteGameId === gameId
        );

        if (matchingButton) {
            matchingButton.focus();
            return;
        }

        if (favoriteButtons.length > 0) {
            favoriteButtons[0].focus();
            return;
        }

        if (
            resetLibraryFiltersButton &&
            libraryEmptyState &&
            !libraryEmptyState.hidden
        ) {
            resetLibraryFiltersButton.focus();
        }
    }

    function initializeGameSorting() {
        updateSortMenu();
        updateSortDirectionButton();

        gameSortButton.addEventListener(
            "click",
            () => {
                playAudioEffect("playClick");

                if (gameSortMenu.hidden) {
                    openSortMenu();
                } else {
                    closeSortMenu();
                }
            }
        );

        gameSortMenu.addEventListener(
            "click",
            event => {
                const option = event.target.closest(
                    "[data-sort-mode]"
                );

                if (!option) {
                    return;
                }

                playAudioEffect("playClick");

                sortMode = option.dataset.sortMode;
                sortDirection = getSavedSortDirection(sortMode);
                MiniArcadeStorage.setSetting(
                    SORT_MODE_SETTING,
                    sortMode
                );
                updateSortMenu();
                updateSortDirectionButton();
                renderGameLibrary();
                closeSortMenu();

                if (event.detail === 0) {
                    gameSortButton.focus();
                }
            }
        );

        gameSortButton.addEventListener(
            "keydown",
            event => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    openSortMenu();
                    focusSortOption(
                        event.key === "ArrowDown"
                            ? getCurrentSortOptionIndex()
                            : (getCurrentSortOptionIndex() - 1 +
                                gameSortOptions.length) %
                                gameSortOptions.length
                    );
                }
            }
        );

        gameSortMenu.addEventListener(
            "keydown",
            event => {
                if (event.key === "Escape") {
                    event.preventDefault();
                    closeSortMenu();
                    gameSortButton.focus();
                    return;
                }

                const focusedIndex = gameSortOptions.indexOf(
                    document.activeElement
                );

                if (
                    event.key === "ArrowDown" ||
                    event.key === "ArrowUp"
                ) {
                    event.preventDefault();
                    const direction =
                        event.key === "ArrowDown" ? 1 : -1;
                    const nextIndex =
                        (focusedIndex + direction +
                            gameSortOptions.length) %
                        gameSortOptions.length;

                    focusSortOption(nextIndex);
                } else if (event.key === "Home") {
                    event.preventDefault();
                    focusSortOption(0);
                } else if (event.key === "End") {
                    event.preventDefault();
                    focusSortOption(gameSortOptions.length - 1);
                }
            }
        );

        gameSortMenu.addEventListener(
            "focusout",
            event => {
                if (
                    !gameSortButton.parentElement.contains(
                        event.relatedTarget
                    )
                ) {
                    closeSortMenu();
                }
            }
        );

        document.addEventListener(
            "click",
            event => {
                if (
                    !gameSortButton.parentElement.contains(
                        event.target
                    )
                ) {
                    closeSortMenu();
                }
            }
        );

        sortDirectionButton.addEventListener(
            "click",
            () => {
                playAudioEffect("playClick");

                sortDirection =
                    sortDirection === "asc" ? "desc" : "asc";

                MiniArcadeStorage.setSetting(
                    `${SORT_DIRECTION_SETTING_PREFIX}${sortMode}`,
                    sortDirection
                );

                updateSortDirectionButton();
                renderGameLibrary();
            }
        );
    }

    function updateSortMenu() {
        const selectedOption = gameSortOptions.find(
            option => option.dataset.sortMode === sortMode
        );

        if (!selectedOption) {
            console.error(
                "Honeycat Arcade：找不到對應的遊戲排序選項。",
                sortMode
            );
            return;
        }

        gameSortValue.textContent =
            selectedOption.textContent.trim();

        gameSortOptions.forEach(option => {
            option.setAttribute(
                "aria-checked",
                String(option === selectedOption)
            );
        });
    }

    function openSortMenu() {
        gameSortMenu.hidden = false;
        gameSortButton.setAttribute("aria-expanded", "true");
        focusSortOption(getCurrentSortOptionIndex());
    }

    function closeSortMenu() {
        gameSortMenu.hidden = true;
        gameSortButton.setAttribute("aria-expanded", "false");
    }

    function getCurrentSortOptionIndex() {
        return gameSortOptions.findIndex(
            option => option.dataset.sortMode === sortMode
        );
    }

    function focusSortOption(index) {
        gameSortOptions[index]?.focus();
    }

    function getSavedSortDirection(mode) {
        const savedDirection =
            MiniArcadeStorage.getSetting(
                `${SORT_DIRECTION_SETTING_PREFIX}${mode}`
            );

        if (savedDirection === "asc" || savedDirection === "desc") {
            return savedDirection;
        }

        return mode === "recent" ? "desc" : "asc";
    }

    function updateSortDirectionButton() {
        if (sortMode === "recent") {
            const newestFirst = sortDirection === "desc";

            sortDirectionButton.textContent = newestFirst
                ? t("library.sortDir.recent.desc")
                : t("library.sortDir.recent.asc");
            sortDirectionButton.setAttribute(
                "aria-label",
                t("library.sortDirectionAria")
            );
            return;
        }

        const ascending = sortDirection === "asc";

        sortDirectionButton.textContent = ascending
            ? t("library.sortDir.name.asc")
            : t("library.sortDir.name.desc");
        sortDirectionButton.setAttribute(
            "aria-label",
            t("library.sortDirectionAria")
        );
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function createGameCardTagsMarkup(game) {
        const categoryText =
            typeof game.category === "string"
                ? game.category.trim()
                : "";
        const customTags = Array.isArray(game.tags)
            ? game.tags
                .map(tag => (typeof tag === "string" ? tag.trim() : ""))
                .filter(Boolean)
            : [];
        const tagElements = [];

        if (categoryText) {
            tagElements.push(
                `<span class="game-card-tag game-card-category">${escapeHtml(categoryText)}</span>`
            );
        }

        customTags.forEach(tag => {
            if (tag !== categoryText) {
                tagElements.push(
                    `<span class="game-card-tag">${escapeHtml(tag)}</span>`
                );
            }
        });

        if (tagElements.length === 0) {
            return "";
        }

        return `
                <div class="game-card-tags">
                    ${tagElements.join("")}
                </div>
        `;
    }

    /**
     * 建立遊戲卡片
     */
    function createGameCard(
        game,
        isFavorited = typeof MiniArcadeStorage.isFavorite === "function"
            ? MiniArcadeStorage.isFavorite(game.id)
            : false
    ) {

        const card =
            document.createElement("article");

        card.className = isFavorited
            ? "game-card is-favorite"
            : "game-card";

        const bestScore =
            MiniArcadeStorage.getBestScore(
                game.id
            );

        const playCount =
            typeof MiniArcadeStorage.getPlayCount === "function"
                ? MiniArcadeStorage.getPlayCount(game.id)
                : 0;

        const tagsMarkup =
            createGameCardTagsMarkup(game);

        const bestLabel = escapeHtml(
            `${t("library.card.best")} ${bestScore}`
        );
        const playsLabel = escapeHtml(
            `${t("library.card.plays")} ${t("library.card.playsUnit", { count: playCount })}`
        );
        const playCta = escapeHtml(t("library.card.play"));

        card.innerHTML = `
            <div class="game-card-top">
                <div class="game-card-icon">
                    ${escapeHtml(game.icon ?? "")}
                </div>

                <button
                    class="game-favorite-button${isFavorited ? " is-favorited" : ""}"
                    type="button"
                    aria-pressed="${isFavorited ? "true" : "false"}"
                >
                    <svg
                        class="game-favorite-icon"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <polygon points="12 2.75 14.95 8.73 21.55 9.69 16.77 14.35 17.9 20.93 12 17.82 6.1 20.93 7.23 14.35 2.45 9.69 9.05 8.73 12 2.75" />
                    </svg>
                </button>
            </div>

            <div class="game-card-content">
                ${tagsMarkup}
                <h3>${escapeHtml(game.name)}</h3>

                <p>
                    ${escapeHtml(game.description ?? "")}
                </p>

                <div class="game-card-footer">

                    <div class="game-card-stats">
                        <span>${bestLabel}</span>
                        <span>${playsLabel}</span>
                    </div>

                    <button
                        class="primary-button game-play-button"
                        type="button"
                        data-game-id="${escapeHtml(game.id)}"
                    >
                        ${playCta}
                    </button>

                </div>

            </div>
        `;

        const favoriteButton =
            card.querySelector(".game-favorite-button");

        if (favoriteButton) {
            favoriteButton.dataset.favoriteGameId = game.id;
            const favLabel = isFavorited
                ? t("library.favoriteRemove", { name: game.name })
                : t("library.favoriteAdd", { name: game.name });
            favoriteButton.setAttribute("aria-label", favLabel);
            favoriteButton.setAttribute("title", favLabel);

            favoriteButton.addEventListener("click", event => {
                event.stopPropagation();
                playAudioEffect("playClick");

                if (typeof MiniArcadeStorage.toggleFavorite === "function") {
                    MiniArcadeStorage.toggleFavorite(game.id);
                }

                if (
                    window.MiniArcadeAchievements &&
                    typeof window.MiniArcadeAchievements.evaluate === "function"
                ) {
                    window.MiniArcadeAchievements.evaluate({
                        favoriteToggled: true
                    });
                }

                renderGameLibrary();

                if (event.detail === 0) {
                    focusFavoriteButtonAfterRender(game.id);
                }
            });
        }

        const playButton = card.querySelector(".game-play-button");

        card.addEventListener(
            "click",
            () => openGame(game, { triggerElement: playButton })
        );

        return card;
    }

    /* =========================================
       Dynamic Game Module Loader (Lazy Loading)
       ========================================= */

    const loadedStylePromises = new Map();
    const loadedScriptPromises = new Map();
    let activeGameLoadToken = 0;

    function resolveRegisteredGameModule(gameMeta) {
        if (!gameMeta) {
            return null;
        }

        if (typeof gameMeta.launch === "function") {
            return gameMeta;
        }

        const registry = window.MiniArcadeGames || {};

        if (
            gameMeta.registryKey &&
            registry[gameMeta.registryKey] &&
            typeof registry[gameMeta.registryKey].launch === "function"
        ) {
            return registry[gameMeta.registryKey];
        }

        const matched = Object.values(registry).find(
            entry =>
                entry &&
                entry.id === gameMeta.id &&
                typeof entry.launch === "function"
        );

        return matched || null;
    }

    function isStyleLoadedInDom(href) {
        return Boolean(
            document.head &&
            document.head.querySelector(
                `link[rel="stylesheet"][data-game-asset="${CSS.escape(href)}"], link[rel="stylesheet"][href="${CSS.escape(href)}"]`
            )
        );
    }

    function ensureStylesheetLoaded(href) {
        if (!href) {
            return Promise.resolve();
        }

        if (loadedStylePromises.has(href)) {
            return loadedStylePromises.get(href);
        }

        if (isStyleLoadedInDom(href)) {
            const resolved = Promise.resolve();
            loadedStylePromises.set(href, resolved);
            return resolved;
        }

        const promise = new Promise((resolve, reject) => {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = href;
            link.dataset.gameAsset = href;

            link.addEventListener("load", () => resolve(), { once: true });
            link.addEventListener(
                "error",
                () => {
                    link.remove();
                    loadedStylePromises.delete(href);
                    reject(new Error(`Failed to load stylesheet: ${href}`));
                },
                { once: true }
            );

            document.head.appendChild(link);
        });

        loadedStylePromises.set(href, promise);
        return promise;
    }

    function ensureScriptLoaded(src) {
        if (!src) {
            return Promise.resolve();
        }

        if (loadedScriptPromises.has(src)) {
            return loadedScriptPromises.get(src);
        }

        const existing = document.querySelector(
            `script[data-game-asset="${CSS.escape(src)}"], script[src="${CSS.escape(src)}"]`
        );

        if (existing) {
            const resolved = Promise.resolve();
            loadedScriptPromises.set(src, resolved);
            return resolved;
        }

        const promise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = src;
            script.async = false;
            script.dataset.gameAsset = src;

            script.addEventListener("load", () => resolve(), { once: true });
            script.addEventListener(
                "error",
                () => {
                    script.remove();
                    loadedScriptPromises.delete(src);
                    reject(new Error(`Failed to load script: ${src}`));
                },
                { once: true }
            );

            document.body.appendChild(script);
        });

        loadedScriptPromises.set(src, promise);
        return promise;
    }

    async function loadGameModule(gameMeta) {
        const styles = Array.isArray(gameMeta.styles) ? gameMeta.styles : [];
        const scripts = Array.isArray(gameMeta.scripts) ? gameMeta.scripts : [];

        const existingModule = resolveRegisteredGameModule(gameMeta);
        const styleTasks = styles.map(ensureStylesheetLoaded);

        if (existingModule) {
            await Promise.all(styleTasks);
            return existingModule;
        }

        await Promise.all([
            ...styleTasks,
            ...scripts.map(ensureScriptLoaded)
        ]);

        const loadedModule = resolveRegisteredGameModule(gameMeta);

        if (!loadedModule) {
            scripts.forEach(src => {
                loadedScriptPromises.delete(src);
                const el = document.querySelector(
                    `script[data-game-asset="${CSS.escape(src)}"]`
                );
                if (el) {
                    el.remove();
                }
            });
            throw new Error(`Game module did not register: ${gameMeta.id}`);
        }

        return loadedModule;
    }

    function setGameModalControlsState({ loading = false, error = false } = {}) {
        if (pauseButton) {
            pauseButton.disabled = loading || error;
        }
        if (instructionsButton) {
            instructionsButton.disabled = loading || error;
        }
        if (restartButton) {
            restartButton.disabled = loading;
        }
    }

    function renderGameLoadingState(gameMeta) {
        gameContainer.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.className = "game-loading-state";
        wrapper.setAttribute("role", "status");
        wrapper.setAttribute("aria-live", "polite");

        const spinner = document.createElement("div");
        spinner.className = "game-loading-spinner";
        spinner.setAttribute("aria-hidden", "true");

        const text = document.createElement("p");
        text.className = "game-loading-text";
        text.textContent = t("game.loading", { name: gameMeta.name });

        wrapper.appendChild(spinner);
        wrapper.appendChild(text);
        gameContainer.appendChild(wrapper);
    }

    function renderGameLoadErrorState(gameMeta) {
        gameContainer.innerHTML = "";

        const wrapper = document.createElement("div");
        wrapper.className = "game-load-error";
        wrapper.setAttribute("role", "alert");

        const title = document.createElement("h3");
        title.className = "game-load-error-title";
        title.textContent = t("game.loadErrorTitle");

        const desc = document.createElement("p");
        desc.className = "game-load-error-desc";
        desc.textContent = t("game.loadErrorDesc", { name: gameMeta.name });

        const retryButton = document.createElement("button");
        retryButton.type = "button";
        retryButton.className = "primary-button game-load-retry-button";
        retryButton.textContent = t("game.retryLoad");
        retryButton.addEventListener("click", () => {
            openGame(gameMeta, { skipClickSound: false });
        });

        wrapper.appendChild(title);
        wrapper.appendChild(desc);
        wrapper.appendChild(retryButton);
        gameContainer.appendChild(wrapper);
    }

    function mountLoadedGame(gameMeta, gameModule) {
        const resolvedGame = Object.assign({}, gameMeta, gameModule);
        currentGame = resolvedGame;

        setGameModalControlsState({ loading: false, error: false });
        gameContainer.innerHTML = "";

        currentGameInstance =
            gameModule.launch(
                gameContainer,
                {
                    updateScore,
                    recordScore,
                    markGameInProgress,
                    reportInvalidAction,
                    reportValidAction,
                    audio: window.MiniArcadeAudio,
                    utils: window.MiniArcadeUtils,
                    gamepad: window.MiniArcadeGamepad
                }
            );

        MiniArcadeStorage.recordGamePlayed(resolvedGame.id);

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.evaluate === "function"
        ) {
            window.MiniArcadeAchievements.evaluate({ gameId: resolvedGame.id });
        }

        renderHeroActions();
        renderGameLibrary();
        syncUrlForGame(resolvedGame);
    }

    /* =========================================
       Open Game
       ========================================= */

    function openGame(game, options = {}) {

        if (!game || !game.id) {
            console.error(
                "Honeycat Arcade：無法啟動遊戲。",
                game
            );

            return;
        }

        const shouldSkipClickSound = Boolean(
            options && (options.fromUrl || options.skipClickSound)
        );

        if (!shouldSkipClickSound) {
            playAudioEffect("playClick");
        }

        const wasGameModalOpen = gameModal.classList.contains("is-open");
        if (!wasGameModalOpen) {
            captureModalTrigger(gameModal, options.triggerElement || null);
        }

        /*
         * 重要：
         * 如果目前已經有遊戲，
         * 先完整清理。
         *
         * 這修正了舊版 restart
         * 可能留下多個 timer / keyboard listener
         * 的問題。
         */
        const loadToken = ++activeGameLoadToken;
        destroyCurrentGame();

        currentGame = game;
        currentGameIsOver = false;
        pausedByInstructions = false;
        autoPausedFallback = false;
        resetGameStatus();
        resetNewBestCelebration();

        gameTitle.textContent =
            game.name;

        updateScore(0);

        gameContainer.innerHTML = "";

        gameModal.classList.remove("hidden");
        gameModal.classList.add("is-open");

        syncModalOpenBodyClass();
        focusModalContainer(gameModal);

        window.getSelection?.()?.removeAllRanges();

        const preloadedModule = resolveRegisteredGameModule(game);
        const requiredStyles = Array.isArray(game.styles) ? game.styles : [];
        const allStylesReady = requiredStyles.every(isStyleLoadedInDom);

        if (preloadedModule && allStylesReady) {
            mountLoadedGame(game, preloadedModule);
            return;
        }

        setGameModalControlsState({ loading: true, error: false });
        renderGameLoadingState(game);

        loadGameModule(game)
            .then(loadedModule => {
                if (
                    loadToken !== activeGameLoadToken ||
                    !gameModal.classList.contains("is-open")
                ) {
                    return;
                }

                mountLoadedGame(game, loadedModule);
            })
            .catch(error => {
                if (
                    loadToken !== activeGameLoadToken ||
                    !gameModal.classList.contains("is-open")
                ) {
                    return;
                }

                console.warn(
                    `Honeycat Arcade：載入遊戲模組失敗（${game.id}）。`,
                    error
                );
                setGameModalControlsState({ loading: false, error: true });
                renderGameLoadErrorState(game);
            });
    }

    /* =========================================
       Destroy Current Game
       ========================================= */

    function destroyCurrentGame() {

        if (
            currentGameInstance &&
            typeof currentGameInstance.destroy === "function"
        ) {

            currentGameInstance.destroy();
        }

        currentGameInstance = null;

        gameContainer.innerHTML = "";
    }

    /* =========================================
       Close Game
       ========================================= */

    function closeGame(options = {}) {

        const fromUrl = Boolean(options && options.fromUrl);
        const closedGameId = currentGame ? currentGame.id : null;

        if (
            !fromUrl &&
            (currentGame || gameModal.classList.contains("is-open"))
        ) {
            playAudioEffect("playClick");
        }

        activeGameLoadToken++;
        destroyCurrentGame();
        setGameModalControlsState({ loading: false, error: false });
        resetGameStatus();
        resetNewBestCelebration();

        if (isInstructionsOpen()) {
            instructionsModal.classList.add("hidden");
            instructionsModal.classList.remove("is-open");
            modalTriggerMap.delete(instructionsModal);
        }

        currentGame = null;
        currentGameIsOver = false;
        pausedByInstructions = false;
        autoPausedFallback = false;

        gameModal.classList.add("hidden");
        gameModal.classList.remove(
            "is-open"
        );

        syncModalOpenBodyClass();

        clearGameFromUrl();
        renderHeroActions();

        const fallbackCardButton =
            closedGameId && gameGrid
                ? gameGrid.querySelector(
                      `.game-play-button[data-game-id="${CSS.escape(closedGameId)}"]`
                  )
                : null;
        restoreModalFocus(gameModal, fallbackCardButton);

        /*
         * 如果遊戲視窗正在全螢幕，
         * 關閉遊戲時一併退出。
         */
        exitFullscreenIfNeeded();
    }

    /* =========================================
       Score & Celebration
       ========================================= */

    function isReducedMotionPreferred() {
        return Boolean(
            reducedMotionEnabled ||
            document.documentElement.dataset.reducedMotion === "true"
        );
    }

    function clearNewBestParticles() {
        if (newBestCelebrationTimer !== null) {
            window.clearTimeout(newBestCelebrationTimer);
            newBestCelebrationTimer = null;
        }

        if (newBestCelebration) {
            newBestCelebration.replaceChildren();
        }
    }

    function resetNewBestCelebration() {
        clearNewBestParticles();

        if (newBestBadge) {
            newBestBadge.hidden = true;
        }
    }

    function triggerNewBestCelebration() {
        clearNewBestParticles();

        if (newBestBadge) {
            newBestBadge.hidden = false;
        }

        if (isReducedMotionPreferred() || !newBestCelebration) {
            return;
        }

        const particleCount = 16;
        const fragment = document.createDocumentFragment();

        for (let index = 0; index < particleCount; index++) {
            const particle = document.createElement("span");
            const spreadRatio =
                particleCount === 1
                    ? 0
                    : index / (particleCount - 1) - 0.5;
            const originX = Math.round(spreadRatio * 96);
            const midX = Math.round(
                spreadRatio * 220 + ((index % 3) - 1) * 14
            );
            const midY = -12 - (index % 4) * 6;
            const endX = Math.round(
                spreadRatio * 300 + (index % 2 === 0 ? 12 : -12)
            );
            const endY = 74 + (index % 5) * 16;
            const rotation =
                (spreadRatio >= 0 ? 1 : -1) * (90 + (index % 4) * 55);
            const delayMs = (index % 4) * 45;
            const durationMs = 980 + (index % 5) * 65;
            const isRound = index % 3 === 0;
            const widthPx = isRound ? 5 : 8;
            const heightPx = isRound ? 5 : 4;
            const color =
                newBestParticleColors[
                    index % newBestParticleColors.length
                ];

            particle.className = "new-best-particle";
            particle.style.setProperty("--origin-x", `${originX}px`);
            particle.style.setProperty("--mid-x", `${midX}px`);
            particle.style.setProperty("--mid-y", `${midY}px`);
            particle.style.setProperty("--end-x", `${endX}px`);
            particle.style.setProperty("--end-y", `${endY}px`);
            particle.style.setProperty("--rot", `${rotation}deg`);
            particle.style.setProperty("--particle-delay", `${delayMs}ms`);
            particle.style.setProperty("--particle-duration", `${durationMs}ms`);
            particle.style.setProperty("--particle-color", color);
            particle.style.setProperty("--particle-width", `${widthPx}px`);
            particle.style.setProperty("--particle-height", `${heightPx}px`);

            fragment.appendChild(particle);
        }

        newBestCelebration.appendChild(fragment);
        newBestCelebrationTimer = window.setTimeout(() => {
            newBestCelebrationTimer = null;

            if (newBestCelebration) {
                newBestCelebration.replaceChildren();
            }
        }, newBestCelebrationDuration);
    }

    function updateScore(score) {
        currentScore = score;
        gameScore.textContent = t("game.score", { score });
    }

    function markGameInProgress() {
        currentGameIsOver = false;
        autoPausedFallback = false;
        resetNewBestCelebration();
        clearAutoPauseStatus();
    }

    /**
     * 儲存遊戲結果
     */
    function recordScore(score) {

        if (!currentGame) {
            return;
        }

        currentGameIsOver = true;

        const result =
            MiniArcadeStorage.saveScore(
                currentGame.id,
                score
            );

        const isNewBest = Boolean(result && result.isNewBest && score > 0);

        if (isNewBest) {
            playAudioEffect("playNewBest");
            triggerNewBestCelebration();
        }

        let dailyCompleted = false;
        const daily = window.MiniArcadeDailyChallenge;

        if (daily && typeof daily.recordScore === "function") {
            const dailyResult = daily.recordScore(currentGame.id, score, {
                gamesList: games
            });

            if (dailyResult && dailyResult.newlyCompleted) {
                dailyCompleted = true;
                if (!isNewBest) {
                    playAudioEffect("playNewBest");
                }
                renderDailyChallengeCard();
            }
        }

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.evaluate === "function"
        ) {
            window.MiniArcadeAchievements.evaluate({
                gameId: currentGame.id,
                score,
                isNewBest,
                dailyCompleted
            });
        }

        renderHeroActions();
        renderGameLibrary();

        if (isStatsModalOpen()) {
            renderStatsModal();
        }

        if (isAchievementsModalOpen()) {
            renderAchievementsModal();
        }

        return result;
    }

    function clearInstructionHintTimer() {
        if (instructionHintDismissTimer !== null) {
            window.clearTimeout(instructionHintDismissTimer);
            instructionHintDismissTimer = null;
        }
    }

    function clearCopyStatusTimers() {
        if (copyStatusFadeTimer !== null) {
            window.clearTimeout(copyStatusFadeTimer);
            copyStatusFadeTimer = null;
        }

        if (copyStatusHideTimer !== null) {
            window.clearTimeout(copyStatusHideTimer);
            copyStatusHideTimer = null;
        }
    }

    function showAutoPauseStatus() {
        copyStatusRequestId++;
        clearInstructionHintTimer();
        clearCopyStatusTimers();

        if (copyGameLinkButton) {
            copyGameLinkButton.classList.remove("is-copied");
        }

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        gameStatusSource = "autoPause";

        if (gameStatus && gameStatusMessage) {
            gameStatus.classList.remove("is-fading");
            gameStatusMessage.textContent = t("game.status.autoPaused");
            gameStatus.hidden = false;
        }
    }

    function clearAutoPauseStatus() {
        if (gameStatusSource !== "autoPause") {
            return;
        }

        gameStatusSource = null;

        if (gameStatus) {
            gameStatus.classList.remove("is-fading");
            gameStatusMessage.textContent = "";
            gameStatus.hidden = true;
        }

        if (document.activeElement === dismissGameStatusButton) {
            dismissGameStatusButton.blur();
        }
    }

    function dismissCopyStatus() {
        clearCopyStatusTimers();

        if (copyGameLinkButton) {
            copyGameLinkButton.classList.remove("is-copied");
        }

        if (gameStatusSource === "copy") {
            gameStatusSource = null;

            if (gameStatus) {
                gameStatus.classList.remove("is-fading");
                gameStatusMessage.textContent = "";
                gameStatus.hidden = true;
            }

            if (document.activeElement === dismissGameStatusButton) {
                dismissGameStatusButton.blur();
            }
        }
    }

    function showCopyLinkStatus(message, isSuccess) {
        if (!gameStatus || !gameStatusMessage) {
            return;
        }

        clearInstructionHintTimer();
        clearCopyStatusTimers();

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        gameStatusSource = "copy";
        gameStatus.classList.remove("is-fading");
        gameStatusMessage.textContent = message;
        gameStatus.hidden = false;

        if (copyGameLinkButton) {
            copyGameLinkButton.classList.toggle(
                "is-copied",
                Boolean(isSuccess)
            );
        }

        if (isReducedMotionPreferred()) {
            copyStatusHideTimer = window.setTimeout(
                dismissCopyStatus,
                copyStatusDisplayDelay
            );
            return;
        }

        copyStatusFadeTimer = window.setTimeout(() => {
            copyStatusFadeTimer = null;

            if (gameStatusSource !== "copy") {
                return;
            }

            gameStatus.classList.add("is-fading");
            copyStatusHideTimer = window.setTimeout(
                dismissCopyStatus,
                copyStatusFadeDelay
            );
        }, copyStatusDisplayDelay);
    }

    function fallbackCopyToClipboard(text, restoreFocusTarget = null) {
        if (!document.body || typeof document.execCommand !== "function") {
            return false;
        }

        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.setAttribute("aria-hidden", "true");
        textarea.tabIndex = -1;
        textarea.style.position = "fixed";
        textarea.style.top = "0";
        textarea.style.left = "-9999px";
        textarea.style.width = "1px";
        textarea.style.height = "1px";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";

        document.body.appendChild(textarea);

        let copied = false;

        try {
            textarea.focus({ preventScroll: true });
            textarea.select();
            textarea.setSelectionRange(0, textarea.value.length);
            copied = Boolean(document.execCommand("copy"));
        } catch {
            copied = false;
        } finally {
            textarea.remove();
            window.getSelection?.()?.removeAllRanges();

            if (
                restoreFocusTarget instanceof HTMLElement &&
                restoreFocusTarget.isConnected
            ) {
                restoreFocusTarget.focus({ preventScroll: true });
            }
        }

        return copied;
    }

    async function handleCopyGameLinkClick(event) {
        playAudioEffect("playClick");

        if (!currentGame || !currentGame.id) {
            return;
        }

        const shareUrl = buildGameShareUrl(currentGame.id);
        const requestId = ++copyStatusRequestId;
        const restoreFocusTarget =
            event && event.detail === 0 ? copyGameLinkButton : null;

        let copied = false;

        if (
            navigator.clipboard &&
            typeof navigator.clipboard.writeText === "function"
        ) {
            try {
                await navigator.clipboard.writeText(shareUrl);
                copied = true;
            } catch {
                copied = fallbackCopyToClipboard(
                    shareUrl,
                    restoreFocusTarget
                );
            }
        } else {
            copied = fallbackCopyToClipboard(
                shareUrl,
                restoreFocusTarget
            );
        }

        if (
            requestId !== copyStatusRequestId ||
            !currentGame ||
            !gameModal.classList.contains("is-open")
        ) {
            return;
        }

        if (copied) {
            showCopyLinkStatus(t("game.status.copySuccess"), true);
        } else {
            showCopyLinkStatus(t("game.status.copyFailed"), false);
        }
    }

    function reportInvalidAction() {
        const now = Date.now();

        if (
            now - firstInvalidActionAt >
            invalidActionWindow
        ) {
            invalidActionCount = 0;
            firstInvalidActionAt = now;
        }

        invalidActionCount++;

        if (
            invalidActionCount >= invalidActionThreshold &&
            !hasShownInstructionHint
        ) {
            copyStatusRequestId++;
            clearCopyStatusTimers();

            if (copyGameLinkButton) {
                copyGameLinkButton.classList.remove("is-copied");
            }

            hasShownInstructionHint = true;
            hasReportedValidActionForHint = false;
            gameStatusSource = "instruction";
            gameStatus.classList.remove("is-fading");
            gameStatusMessage.textContent = t("game.status.invalidAction");
            gameStatus.hidden = false;
            instructionsButton.classList.add(
                "needs-attention"
            );
        }
    }

    function reportValidAction() {
        if (
            gameStatusSource === "autoPause" &&
            currentGameInstance &&
            !isGamePausedForAutoPause()
        ) {
            clearAutoPauseStatus();
        }

        if (
            !hasShownInstructionHint ||
            hasReportedValidActionForHint
        ) {
            return;
        }

        hasReportedValidActionForHint = true;
        clearInstructionHintTimer();

        if (gameStatusSource === "instruction") {
            instructionHintDismissTimer = window.setTimeout(
                dismissInstructionHint,
                instructionHintDismissDelay
            );
        }
    }

    function resetInvalidActionHint() {
        clearInstructionHintTimer();

        invalidActionCount = 0;
        firstInvalidActionAt = 0;
        hasShownInstructionHint = false;
        hasReportedValidActionForHint = false;

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        if (gameStatusSource === "instruction") {
            gameStatusSource = null;

            if (gameStatus) {
                gameStatus.classList.remove("is-fading");
                gameStatusMessage.textContent = "";
                gameStatus.hidden = true;
            }
        }
    }

    function dismissInstructionHint() {
        clearInstructionHintTimer();

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        if (gameStatusSource === "instruction") {
            gameStatusSource = null;

            if (gameStatus) {
                gameStatus.classList.remove("is-fading");
                gameStatusMessage.textContent = "";
                gameStatus.hidden = true;
            }

            if (document.activeElement === dismissGameStatusButton) {
                dismissGameStatusButton.blur();
            }
        }
    }

    function dismissGameStatus() {
        if (gameStatusSource === "copy") {
            dismissCopyStatus();
            return;
        }

        if (gameStatusSource === "autoPause") {
            clearAutoPauseStatus();
            return;
        }

        dismissInstructionHint();
    }

    function resetGameStatus() {
        copyStatusRequestId++;
        dismissCopyStatus();
        clearAutoPauseStatus();
        resetInvalidActionHint();

        if (gameStatus) {
            gameStatusSource = null;
            gameStatus.classList.remove("is-fading");
            gameStatusMessage.textContent = "";
            gameStatus.hidden = true;
        }
    }

    function handleUnhandledGameKey(event) {
        if (
            !currentGame ||
            currentGameIsOver ||
            !gameModal.classList.contains("is-open") ||
            instructionsModal.classList.contains("is-open") ||
            isAchievementsModalOpen() ||
            isSettingsModalOpen() ||
            isStatsModalOpen() ||
            event.defaultPrevented ||
            event.isComposing ||
            [
                "escape",
                "tab",
                "shift",
                "control",
                "alt",
                "meta",
                "capslock"
            ].includes(event.key.toLowerCase()) ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            (
                event.target instanceof HTMLElement &&
                (
                    event.target.isContentEditable ||
                    event.target.closest(
                        "input, textarea, select"
                    ) ||
                    (
                        event.target.closest("button") &&
                        ["enter", " "].includes(
                            event.key.toLowerCase()
                        )
                    )
                )
            ) ||
            gameContainer.querySelector(
                ".tetris-key-binding.is-listening"
            )
        ) {
            return;
        }

        reportInvalidAction();
    }

    /* =========================================
       Restart
       ========================================= */

    function restartGame() {

        if (!currentGame) {
            return;
        }

        /*
         * openGame() 會先 destroy
         * 舊的遊戲 instance。
         */
        openGame(currentGame);
    }

    function getGameOverRestartKeys(gameId) {
        const restartKeysByGame = {
            snake: ["w", "a", "s", "d"],
            "2048": ["w", "a", "s", "d"],
            tetris: ["a", "d", "arrowleft", "arrowright"],
            "flappy-sky": [" "]
        };

        return restartKeysByGame[gameId] || ["r"];
    }

    /* =========================================
       Pause
       ========================================= */

    function isCurrentGamePaused() {
        if (
            currentGameInstance &&
            typeof currentGameInstance.isPaused === "function"
        ) {
            return Boolean(currentGameInstance.isPaused());
        }

        return false;
    }

    function isGamePausedForAutoPause() {
        if (
            currentGameInstance &&
            typeof currentGameInstance.isPaused === "function"
        ) {
            return Boolean(currentGameInstance.isPaused());
        }

        return autoPausedFallback;
    }

    function isInstructionsOpen() {
        return instructionsModal.classList.contains("is-open");
    }

    function isAchievementsModalOpen() {
        return Boolean(
            achievementsModal &&
            achievementsModal.classList.contains("is-open")
        );
    }

    function isSettingsModalOpen() {
        return Boolean(
            settingsModal &&
            settingsModal.classList.contains("is-open")
        );
    }

    function isStatsModalOpen() {
        return Boolean(
            statsModal &&
            statsModal.classList.contains("is-open")
        );
    }

    function syncModalOpenBodyClass() {
        const hasOpenModal =
            gameModal.classList.contains("is-open") ||
            isInstructionsOpen() ||
            isAchievementsModalOpen() ||
            isSettingsModalOpen() ||
            isStatsModalOpen();

        document.body.classList.toggle("modal-open", hasOpenModal);
    }

    /* =========================================
       Modal Accessibility & Focus Trap
       ========================================= */

    const modalTriggerMap = new WeakMap();
    const FOCUSABLE_SELECTOR = [
        "a[href]",
        "button:not([disabled])",
        'input:not([disabled]):not([type="hidden"])',
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])'
    ].join(", ");

    function getTopmostOpenModal() {
        if (isInstructionsOpen()) {
            return instructionsModal;
        }
        if (isAchievementsModalOpen()) {
            return achievementsModal;
        }
        if (isSettingsModalOpen()) {
            return settingsModal;
        }
        if (isStatsModalOpen()) {
            return statsModal;
        }
        if (gameModal && gameModal.classList.contains("is-open")) {
            return gameModal;
        }
        return null;
    }

    function getModalWindowElement(modal) {
        if (!modal) {
            return null;
        }

        return modal.querySelector(
            ".instructions-window, .achievements-window, .settings-window, .stats-window, .game-window"
        );
    }

    function isElementFocusableVisible(element) {
        if (!(element instanceof HTMLElement)) {
            return false;
        }

        if (
            element.hidden ||
            element.hasAttribute("disabled") ||
            element.closest("[hidden]")
        ) {
            return false;
        }

        const style = window.getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") {
            return false;
        }

        return (
            element.offsetWidth > 0 ||
            element.offsetHeight > 0 ||
            element.getClientRects().length > 0
        );
    }

    function getFocusableElements(container) {
        if (!container) {
            return [];
        }

        return Array.from(
            container.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter(isElementFocusableVisible);
    }

    function captureModalTrigger(modal, fallbackTrigger = null) {
        if (!modal) {
            return;
        }

        const active = document.activeElement;
        const candidate =
            active instanceof HTMLElement &&
            active !== document.body &&
            active !== document.documentElement &&
            !modal.contains(active)
                ? active
                : fallbackTrigger instanceof HTMLElement &&
                    !modal.contains(fallbackTrigger)
                  ? fallbackTrigger
                  : null;

        if (candidate) {
            modalTriggerMap.set(modal, candidate);
        }
    }

    function focusModalContainer(modal, preferredElement = null) {
        if (!modal) {
            return;
        }

        if (
            preferredElement instanceof HTMLElement &&
            modal.contains(preferredElement) &&
            isElementFocusableVisible(preferredElement)
        ) {
            preferredElement.focus({ preventScroll: true });
            return;
        }

        const modalWindow = getModalWindowElement(modal);
        if (modalWindow instanceof HTMLElement) {
            modalWindow.focus({ preventScroll: true });
        }
    }

    function restoreModalFocus(modal, fallbackElement = null) {
        if (!modal) {
            return;
        }

        const savedTrigger = modalTriggerMap.get(modal);
        modalTriggerMap.delete(modal);

        const target =
            savedTrigger instanceof HTMLElement &&
            savedTrigger.isConnected &&
            isElementFocusableVisible(savedTrigger)
                ? savedTrigger
                : fallbackElement instanceof HTMLElement &&
                    fallbackElement.isConnected &&
                    isElementFocusableVisible(fallbackElement)
                  ? fallbackElement
                  : null;

        if (target) {
            target.focus({ preventScroll: true });
            return;
        }

        const nextTopModal = getTopmostOpenModal();
        if (nextTopModal) {
            focusModalContainer(nextTopModal);
        }
    }

    function handleModalFocusTrapKey(event) {
        if (event.key !== "Tab") {
            return false;
        }

        const topModal = getTopmostOpenModal();
        if (!topModal) {
            return false;
        }

        const focusables = getFocusableElements(topModal);
        const modalWindow = getModalWindowElement(topModal);

        if (focusables.length === 0) {
            event.preventDefault();
            if (modalWindow instanceof HTMLElement) {
                modalWindow.focus({ preventScroll: true });
            }
            return true;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!topModal.contains(active)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus({ preventScroll: true });
            return true;
        }

        if (event.shiftKey) {
            if (active === first || active === modalWindow) {
                event.preventDefault();
                last.focus({ preventScroll: true });
                return true;
            }
        } else if (active === last) {
            event.preventDefault();
            first.focus({ preventScroll: true });
            return true;
        }

        return false;
    }

    function togglePause() {

        if (
            currentGameInstance &&
            typeof currentGameInstance.togglePause === "function"
        ) {

            currentGameInstance.togglePause();
            playAudioEffect("playPause");

            if (typeof currentGameInstance.isPaused === "function") {
                autoPausedFallback = Boolean(currentGameInstance.isPaused());
            } else {
                autoPausedFallback = !autoPausedFallback;
            }

            if (!isGamePausedForAutoPause()) {
                clearAutoPauseStatus();
            }
        }

        if (document.activeElement === pauseButton) {
            pauseButton.blur();
        }
    }

    function autoPauseCurrentGame() {
        if (
            !currentGame ||
            currentGameIsOver ||
            !gameModal.classList.contains("is-open") ||
            isInstructionsOpen() ||
            isAchievementsModalOpen() ||
            isSettingsModalOpen() ||
            isStatsModalOpen() ||
            !currentGameInstance ||
            typeof currentGameInstance.togglePause !== "function"
        ) {
            return;
        }

        const hasIsPaused =
            typeof currentGameInstance.isPaused === "function";
        const alreadyPaused = hasIsPaused
            ? Boolean(currentGameInstance.isPaused())
            : autoPausedFallback;

        if (alreadyPaused) {
            return;
        }

        currentGameInstance.togglePause();

        const nowPaused = hasIsPaused
            ? Boolean(currentGameInstance.isPaused())
            : true;

        if (nowPaused) {
            autoPausedFallback = true;
            showAutoPauseStatus();
        }
    }

    /* =========================================
       Instructions
       ========================================= */

    function showInstructions() {

        if (!currentGame || typeof currentGame.instructions !== "string") {
            return;
        }

        const wasAlreadyOpen = isInstructionsOpen();

        if (!wasAlreadyOpen) {
            captureModalTrigger(instructionsModal, instructionsButton);
            playAudioEffect("playClick");
        }

        resetInvalidActionHint();

        instructionsContent.innerHTML =
            currentGame.instructions;

        instructionsModal.classList.remove("hidden");
        instructionsModal.classList.add(
            "is-open"
        );
        syncModalOpenBodyClass();

        focusModalContainer(instructionsModal, closeInstructionsButton);

        if (
            !wasAlreadyOpen &&
            !currentGameIsOver &&
            currentGameInstance &&
            typeof currentGameInstance.togglePause === "function" &&
            !isCurrentGamePaused()
        ) {
            currentGameInstance.togglePause();
            pausedByInstructions = isCurrentGamePaused();
        }
    }

    function hideInstructions() {

        if (!isInstructionsOpen()) {
            return;
        }

        playAudioEffect("playClick");

        instructionsModal.classList.add("hidden");
        instructionsModal.classList.remove(
            "is-open"
        );
        syncModalOpenBodyClass();

        restoreModalFocus(instructionsModal, instructionsButton);

        const shouldResume = pausedByInstructions;
        pausedByInstructions = false;

        if (
            shouldResume &&
            !currentGameIsOver &&
            currentGameInstance &&
            typeof currentGameInstance.togglePause === "function" &&
            isCurrentGamePaused()
        ) {
            currentGameInstance.togglePause();
        }
    }

    /* =========================================
       Stats & History Modal
       ========================================= */

    function formatStatsTimestamp(value) {
        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.formatDateTime === "function"
        ) {
            return window.MiniArcadeI18n.formatDateTime(value);
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");

        return `${year}/${month}/${day} ${hours}:${minutes}`;
    }

    function formatStatsShortDate(value) {
        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${month}/${day}`;
    }

    function formatAverageScore(history) {
        if (!Array.isArray(history) || history.length === 0) {
            return "—";
        }

        const totalScore = history.reduce(
            (sum, entry) => sum + entry.score,
            0
        );
        const average = totalScore / history.length;

        return Number.isInteger(average)
            ? String(average)
            : average.toFixed(1).replace(/\.0$/, "");
    }

    function getSelectedStatsGame() {
        if (games.length === 0) {
            return null;
        }

        const matchedGame = games.find(
            game => game.id === selectedStatsGameId
        );

        if (matchedGame) {
            return matchedGame;
        }

        selectedStatsGameId = games[0].id;
        return games[0];
    }

    function createSvgElement(tagName, attributes = {}) {
        const element = document.createElementNS(
            "http://www.w3.org/2000/svg",
            tagName
        );

        Object.entries(attributes).forEach(([key, value]) => {
            element.setAttribute(key, String(value));
        });

        return element;
    }

    function renderStatsTabs(activeGame) {
        if (!statsGameTabs) {
            return;
        }

        statsGameTabs.innerHTML = "";

        games.forEach(game => {
            const isActive = Boolean(activeGame && game.id === activeGame.id);
            const tab = document.createElement("button");

            tab.type = "button";
            tab.className = isActive ? "stats-tab is-active" : "stats-tab";
            tab.setAttribute("role", "tab");
            tab.setAttribute("aria-selected", String(isActive));
            tab.tabIndex = isActive ? 0 : -1;
            tab.dataset.gameId = game.id;

            const iconSpan = document.createElement("span");
            iconSpan.className = "stats-tab-icon";
            iconSpan.setAttribute("aria-hidden", "true");
            iconSpan.textContent = game.icon;

            const nameSpan = document.createElement("span");
            nameSpan.className = "stats-tab-name";
            nameSpan.textContent = game.name;

            tab.appendChild(iconSpan);
            tab.appendChild(nameSpan);
            statsGameTabs.appendChild(tab);
        });
    }

    function renderStatsSummary({ bestScore, history, playCount, lastPlayed }) {
        if (!statsSummaryGrid) {
            return;
        }

        statsSummaryGrid.innerHTML = "";

        const parsedLatestHistoryMs =
            history.length > 0
                ? Date.parse(history[0].date)
                : NaN;
        const resolvedLastPlayedMs =
            lastPlayed > 0
                ? lastPlayed
                : (Number.isFinite(parsedLatestHistoryMs) && parsedLatestHistoryMs > 0
                    ? parsedLatestHistoryMs
                    : 0);
        const lastPlayedText =
            resolvedLastPlayedMs > 0
                ? formatStatsTimestamp(resolvedLastPlayedMs)
                : t("stats.neverPlayed");

        const cards = [
            {
                label: t("stats.metric.best"),
                value: String(bestScore),
                compact: false
            },
            {
                label: t("stats.metric.average"),
                value: formatAverageScore(history),
                compact: false
            },
            {
                label: t("stats.metric.plays"),
                value: t("library.card.playsUnit", { count: playCount }),
                compact: false
            },
            {
                label: t("stats.metric.lastPlayed"),
                value: lastPlayedText,
                compact: true
            }
        ];

        cards.forEach(item => {
            const card = document.createElement("div");
            card.className = "stats-summary-card";

            const label = document.createElement("span");
            label.className = "stats-summary-label";
            label.textContent = item.label;

            const value = document.createElement("strong");
            value.className = item.compact
                ? "stats-summary-value stats-summary-value--compact"
                : "stats-summary-value";
            value.textContent = item.value;

            card.appendChild(label);
            card.appendChild(value);
            statsSummaryGrid.appendChild(card);
        });
    }

    function renderStatsChart(history, bestScore, game) {
        if (!statsChartContainer) {
            return;
        }

        statsChartContainer.innerHTML = "";

        if (!Array.isArray(history) || history.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.className = "stats-empty-state";
            emptyState.textContent = t("stats.chart.empty", {
                name: game.name
            });
            statsChartContainer.appendChild(emptyState);
            return;
        }

        const pointsData = history.slice(0, 20).reverse();
        const scores = pointsData.map(entry => entry.score);
        const minScore = Math.min(...scores);
        const maxScore = Math.max(...scores);
        const scoreRange = maxScore - minScore;

        const width = 480;
        const height = 180;
        const padLeft = 52;
        const padRight = 22;
        const padTop = 24;
        const padBottom = 30;
        const plotWidth = width - padLeft - padRight;
        const plotHeight = height - padTop - padBottom;
        const plotRight = padLeft + plotWidth;
        const plotBottom = padTop + plotHeight;
        const midY = padTop + plotHeight / 2;

        const svg = createSvgElement("svg", {
            class: "stats-trend-svg",
            viewBox: `0 0 ${width} ${height}`,
            role: "img",
            "aria-label": t("stats.chart.aria", {
                name: game.name,
                count: pointsData.length,
                max: maxScore
            })
        });

        if (pointsData.length === 1) {
            const singleEntry = pointsData[0];
            const centerX = padLeft + plotWidth / 2;
            const isBest = bestScore > 0 && singleEntry.score === bestScore;
            const shortDate = formatStatsShortDate(singleEntry.date);

            svg.appendChild(
                createSvgElement("line", {
                    class: "stats-chart-grid",
                    x1: padLeft,
                    y1: midY,
                    x2: plotRight,
                    y2: midY
                })
            );
            svg.appendChild(
                createSvgElement("line", {
                    class: "stats-chart-grid stats-chart-grid--baseline",
                    x1: padLeft,
                    y1: plotBottom,
                    x2: plotRight,
                    y2: plotBottom
                })
            );

            const yLabel = createSvgElement("text", {
                class: "stats-chart-axis-label",
                x: padLeft - 8,
                y: midY,
                "text-anchor": "end",
                "dominant-baseline": "middle"
            });
            yLabel.textContent = String(singleEntry.score);
            svg.appendChild(yLabel);

            svg.appendChild(
                createSvgElement("circle", {
                    class: "stats-chart-point-halo",
                    cx: centerX,
                    cy: midY,
                    r: 10
                })
            );

            const dot = createSvgElement("circle", {
                class: isBest
                    ? "stats-chart-point stats-chart-point--best"
                    : "stats-chart-point stats-chart-point--single",
                cx: centerX,
                cy: midY,
                r: 5
            });
            const title = createSvgElement("title");
            title.textContent = t("stats.chart.pointTitle", {
                index: 1,
                score: singleEntry.score,
                date: formatStatsTimestamp(singleEntry.date)
            });
            dot.appendChild(title);
            svg.appendChild(dot);

            const scoreLabel = createSvgElement("text", {
                class: "stats-chart-point-label",
                x: centerX,
                y: midY - 15,
                "text-anchor": "middle"
            });
            scoreLabel.textContent = t("stats.history.scoreUnit", {
                score: singleEntry.score
            });
            svg.appendChild(scoreLabel);

            const xLabel = createSvgElement("text", {
                class: "stats-chart-axis-label",
                x: centerX,
                y: height - 8,
                "text-anchor": "middle"
            });
            xLabel.textContent = shortDate || "#1";
            svg.appendChild(xLabel);

            statsChartContainer.appendChild(svg);
            return;
        }

        if (scoreRange === 0) {
            svg.appendChild(
                createSvgElement("line", {
                    class: "stats-chart-grid",
                    x1: padLeft,
                    y1: midY,
                    x2: plotRight,
                    y2: midY
                })
            );
            svg.appendChild(
                createSvgElement("line", {
                    class: "stats-chart-grid stats-chart-grid--baseline",
                    x1: padLeft,
                    y1: plotBottom,
                    x2: plotRight,
                    y2: plotBottom
                })
            );

            const yLabel = createSvgElement("text", {
                class: "stats-chart-axis-label",
                x: padLeft - 8,
                y: midY,
                "text-anchor": "end",
                "dominant-baseline": "middle"
            });
            yLabel.textContent = String(maxScore);
            svg.appendChild(yLabel);
        } else {
            const gridValues = [
                { y: padTop, text: String(maxScore), baseline: false },
                {
                    y: midY,
                    text: String(Math.round((minScore + maxScore) / 2)),
                    baseline: false
                },
                { y: plotBottom, text: String(minScore), baseline: true }
            ];

            gridValues.forEach(row => {
                svg.appendChild(
                    createSvgElement("line", {
                        class: row.baseline
                            ? "stats-chart-grid stats-chart-grid--baseline"
                            : "stats-chart-grid",
                        x1: padLeft,
                        y1: row.y,
                        x2: plotRight,
                        y2: row.y
                    })
                );

                const label = createSvgElement("text", {
                    class: "stats-chart-axis-label",
                    x: padLeft - 8,
                    y: row.y,
                    "text-anchor": "end",
                    "dominant-baseline": "middle"
                });
                label.textContent = row.text;
                svg.appendChild(label);
            });
        }

        const coords = pointsData.map((entry, index) => {
            const x =
                padLeft +
                (index / (pointsData.length - 1)) * plotWidth;
            const y =
                scoreRange === 0
                    ? midY
                    : padTop +
                      plotHeight -
                      ((entry.score - minScore) / scoreRange) * plotHeight;

            return { x, y, entry, index };
        });

        const areaPathParts = [
            `M ${coords[0].x.toFixed(2)} ${plotBottom}`,
            ...coords.map(
                point => `L ${point.x.toFixed(2)} ${point.y.toFixed(2)}`
            ),
            `L ${coords[coords.length - 1].x.toFixed(2)} ${plotBottom}`,
            "Z"
        ];

        svg.appendChild(
            createSvgElement("path", {
                class: "stats-chart-area",
                d: areaPathParts.join(" ")
            })
        );

        svg.appendChild(
            createSvgElement("polyline", {
                class: "stats-chart-line",
                points: coords
                    .map(
                        point =>
                            `${point.x.toFixed(2)},${point.y.toFixed(2)}`
                    )
                    .join(" ")
            })
        );

        coords.forEach(point => {
            const isBest = bestScore > 0 && point.entry.score === bestScore;
            const circle = createSvgElement("circle", {
                class: isBest
                    ? "stats-chart-point stats-chart-point--best"
                    : "stats-chart-point",
                cx: point.x.toFixed(2),
                cy: point.y.toFixed(2),
                r: isBest ? 4.5 : 3.5
            });
            const title = createSvgElement("title");
            title.textContent = t("stats.chart.pointTitle", {
                index: point.index + 1,
                score: point.entry.score,
                date: formatStatsTimestamp(point.entry.date)
            });
            circle.appendChild(title);
            svg.appendChild(circle);
        });

        const startLabel = createSvgElement("text", {
            class: "stats-chart-axis-label",
            x: padLeft,
            y: height - 8,
            "text-anchor": "start"
        });
        startLabel.textContent = "#1";
        svg.appendChild(startLabel);

        const endLabel = createSvgElement("text", {
            class: "stats-chart-axis-label",
            x: plotRight,
            y: height - 8,
            "text-anchor": "end"
        });
        endLabel.textContent = `#${pointsData.length}`;
        svg.appendChild(endLabel);

        statsChartContainer.appendChild(svg);
    }

    function renderStatsHistory(history, bestScore) {
        if (!statsHistoryList) {
            return;
        }

        statsHistoryList.innerHTML = "";

        const recentHistory = Array.isArray(history)
            ? history.slice(0, 20)
            : [];

        if (recentHistory.length === 0) {
            statsHistoryList.removeAttribute("role");
            const emptyState = document.createElement("div");
            emptyState.className = "stats-empty-state";
            emptyState.textContent = t("stats.history.empty");
            statsHistoryList.appendChild(emptyState);
            return;
        }

        statsHistoryList.setAttribute("role", "list");

        recentHistory.forEach((entry, index) => {
            const item = document.createElement("div");
            item.className = "stats-history-item";
            item.setAttribute("role", "listitem");

            const meta = document.createElement("div");
            meta.className = "stats-history-meta";

            const rank = document.createElement("span");
            rank.className = "stats-history-rank";
            rank.textContent = `#${index + 1}`;

            const dateText = document.createElement("span");
            dateText.className = "stats-history-date";
            dateText.textContent = formatStatsTimestamp(entry.date);

            meta.appendChild(rank);
            meta.appendChild(dateText);

            const result = document.createElement("div");
            result.className = "stats-history-result";

            if (bestScore > 0 && entry.score === bestScore) {
                const badge = document.createElement("span");
                badge.className = "stats-best-badge";
                badge.textContent = t("stats.history.bestBadge");
                result.appendChild(badge);
            }

            const scoreText = document.createElement("span");
            scoreText.className = "stats-history-score";
            scoreText.textContent = t("stats.history.scoreUnit", {
                score: entry.score
            });
            result.appendChild(scoreText);

            item.appendChild(meta);
            item.appendChild(result);
            statsHistoryList.appendChild(item);
        });
    }

    function renderStatsModal() {
        const activeGame = getSelectedStatsGame();

        renderStatsTabs(activeGame);

        if (!activeGame) {
            if (statsSummaryGrid) {
                statsSummaryGrid.innerHTML = "";
            }
            if (statsChartContainer) {
                statsChartContainer.innerHTML = "";
            }
            if (statsHistoryList) {
                statsHistoryList.innerHTML = "";
            }
            if (resetSingleGameButton) {
                resetSingleGameButton.disabled = true;
            }
            return;
        }

        const rawBestScore = MiniArcadeStorage.getBestScore(activeGame.id);
        const bestScore = Number.isFinite(rawBestScore) ? rawBestScore : 0;
        const rawHistory = MiniArcadeStorage.getHistory(activeGame.id);
        const history = Array.isArray(rawHistory) ? rawHistory : [];
        const playCount =
            typeof MiniArcadeStorage.getPlayCount === "function"
                ? MiniArcadeStorage.getPlayCount(activeGame.id)
                : history.length;
        const lastPlayed = MiniArcadeStorage.getLastPlayed(activeGame.id);

        renderStatsSummary({
            bestScore,
            history,
            playCount,
            lastPlayed
        });
        renderStatsChart(history, bestScore, activeGame);
        renderStatsHistory(history, bestScore);

        if (resetSingleGameButton) {
            resetSingleGameButton.disabled = false;
            resetSingleGameButton.textContent = t("stats.danger.resetSingle");
        }
    }

    function setStatsFeedback(message) {
        if (!statsFeedback) {
            return;
        }

        statsFeedback.textContent = message;
        statsFeedback.hidden = !message;
    }

    function clearStatsFeedback() {
        setStatsFeedback("");
    }

    function showResetConfirmation(action, options = {}) {
        if (!statsConfirmBox || !statsConfirmMessage || !confirmResetButton) {
            return;
        }

        const activeGame = getSelectedStatsGame();

        if (action === "single" && !activeGame) {
            return;
        }

        pendingStatsResetAction = action;
        clearStatsFeedback();

        if (action === "single") {
            statsConfirmMessage.textContent = t(
                "stats.danger.confirmSingle",
                { name: activeGame.name }
            );
            confirmResetButton.textContent = t("stats.danger.confirm");
        } else {
            statsConfirmMessage.textContent = t("stats.danger.confirmAll");
            confirmResetButton.textContent = t("stats.danger.confirm");
        }

        statsConfirmBox.hidden = false;
        statsConfirmBox.scrollIntoView?.({ block: "nearest" });

        if (options.byKeyboard && cancelResetButton) {
            cancelResetButton.focus();
        }
    }

    function hideResetConfirmation() {
        pendingStatsResetAction = null;

        if (statsConfirmBox) {
            statsConfirmBox.hidden = true;
        }

        if (statsConfirmMessage) {
            statsConfirmMessage.textContent = "";
        }
    }

    function syncAllSettingsFromStorage() {
        const savedTheme =
            MiniArcadeStorage.getSetting(THEME_SETTING);

        if (
            savedTheme === "system" ||
            savedTheme === "light" ||
            savedTheme === "dark"
        ) {
            applyThemePreference(savedTheme, { persist: false });
        } else {
            applyThemePreference("system", { persist: false });
        }

        const savedMotion =
            MiniArcadeStorage.getSetting(REDUCED_MOTION_SETTING);

        if (savedMotion === "true" || savedMotion === "false") {
            applyReducedMotion(savedMotion === "true", { persist: false });
        } else {
            applyReducedMotion(getSystemReducedMotion(), { persist: false });
        }

        if (
            window.MiniArcadeAudio &&
            typeof window.MiniArcadeAudio.reloadFromStorage === "function"
        ) {
            window.MiniArcadeAudio.reloadFromStorage();
        }

        if (
            window.MiniArcadeI18n &&
            typeof window.MiniArcadeI18n.reloadFromStorage === "function"
        ) {
            window.MiniArcadeI18n.reloadFromStorage();
        }

        if (
            window.MiniArcadeDailyChallenge &&
            typeof window.MiniArcadeDailyChallenge.reloadFromStorage ===
                "function"
        ) {
            window.MiniArcadeDailyChallenge.reloadFromStorage();
        }

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.reloadFromStorage ===
                "function"
        ) {
            window.MiniArcadeAchievements.reloadFromStorage();
        }

        const savedSort =
            MiniArcadeStorage.getSetting(SORT_MODE_SETTING);
        sortMode = SORT_MODES.includes(savedSort) ? savedSort : "recent";
        sortDirection = getSavedSortDirection(sortMode);
        updateSortMenu();
        updateSortDirectionButton();
        closeSortMenu();
        updateMuteButton();
        renderSettingsModal();
        renderDailyChallengeCard();

        if (isAchievementsModalOpen()) {
            renderAchievementsModal();
        }
    }

    function resetPlatformUiSettingsAfterClearAll() {
        syncAllSettingsFromStorage();
    }

    function executePendingStatsReset() {
        if (!pendingStatsResetAction) {
            return;
        }

        if (pendingStatsResetAction === "single") {
            const activeGame = getSelectedStatsGame();

            playAudioEffect("playClick");

            if (activeGame) {
                MiniArcadeStorage.clearGameData(activeGame.id);
                hideResetConfirmation();
                renderStatsModal();
                renderHeroActions();
                renderGameLibrary();
                renderDailyChallengeCard();
                if (isAchievementsModalOpen()) {
                    renderAchievementsModal();
                }
                setStatsFeedback(
                    t("stats.danger.feedbackSingle", { name: activeGame.name })
                );
            } else {
                hideResetConfirmation();
            }

            return;
        }

        if (pendingStatsResetAction === "all") {
            playAudioEffect("playClick");

            MiniArcadeStorage.clearAllData();
            resetPlatformUiSettingsAfterClearAll();
            hideResetConfirmation();
            renderStatsModal();
            renderCategoryFilterBar();
            resetLibraryFilters();
            renderHeroActions();
            setStatsFeedback(t("stats.danger.feedbackAll"));
        }
    }

    function selectStatsGame(gameId, options = {}) {
        if (!games.some(game => game.id === gameId)) {
            return;
        }

        selectedStatsGameId = gameId;
        hideResetConfirmation();
        clearStatsFeedback();
        renderStatsModal();

        const activeTab = statsGameTabs?.querySelector(
            '.stats-tab[aria-selected="true"]'
        );

        if (options.focusTab && activeTab instanceof HTMLElement) {
            activeTab.focus();
        }

        activeTab?.scrollIntoView?.({
            block: "nearest",
            inline: "nearest"
        });
    }

    function openStatsModal(options = {}) {
        if (!statsModal) {
            return;
        }

        captureModalTrigger(statsModal, options.triggerElement || statsButton);
        playAudioEffect("playClick");
        closeSortMenu();

        if (
            currentGame &&
            games.some(game => game.id === currentGame.id)
        ) {
            selectedStatsGameId = currentGame.id;
        } else if (
            !selectedStatsGameId ||
            !games.some(game => game.id === selectedStatsGameId)
        ) {
            selectedStatsGameId = games[0]?.id || null;
        }

        hideResetConfirmation();
        clearStatsFeedback();
        renderStatsModal();

        statsModal.classList.remove("hidden");
        statsModal.classList.add("is-open");
        syncModalOpenBodyClass();

        const statsBody = statsModal.querySelector(".stats-body");
        if (statsBody) {
            statsBody.scrollTop = 0;
        }

        statsOpenedByKeyboard = Boolean(options.byKeyboard);
        focusModalContainer(
            statsModal,
            statsOpenedByKeyboard ? closeStatsButton : null
        );
    }

    function closeStatsModal() {
        if (!isStatsModalOpen()) {
            return;
        }

        playAudioEffect("playClick");
        hideResetConfirmation();

        statsModal.classList.add("hidden");
        statsModal.classList.remove("is-open");
        syncModalOpenBodyClass();

        restoreModalFocus(statsModal, statsButton);
        statsOpenedByKeyboard = false;
    }

    /* =========================================
       Daily Challenge & Achievements
       ========================================= */

    function renderDailyChallengeCard() {
        if (!dailyChallengeSection || !dailyChallengeCard) {
            return;
        }

        const daily = window.MiniArcadeDailyChallenge;

        if (!daily || typeof daily.getTodayChallenge !== "function") {
            dailyChallengeSection.hidden = true;
            return;
        }

        const challenge = daily.getTodayChallenge(games);

        if (!challenge) {
            dailyChallengeSection.hidden = true;
            return;
        }

        const progress =
            typeof daily.getProgress === "function"
                ? daily.getProgress()
                : { currentStreak: 0, bestStreak: 0, completedToday: false };

        dailyChallengeSection.hidden = false;
        dailyChallengeCard.classList.toggle(
            "is-completed",
            Boolean(challenge.completed)
        );

        if (dailyChallengeDate) {
            dailyChallengeDate.textContent = challenge.dateKey;
        }

        if (dailyChallengeStatus) {
            dailyChallengeStatus.textContent = challenge.completed
                ? t("daily.status.completed")
                : t("daily.status.pending");
        }

        if (dailyChallengeIcon) {
            dailyChallengeIcon.textContent = challenge.gameIcon;
        }

        if (dailyChallengeHeading) {
            dailyChallengeHeading.textContent = t("daily.heading", {
                name: challenge.gameName
            });
        }

        if (dailyChallengeTarget) {
            dailyChallengeTarget.textContent = t("daily.target", {
                score: challenge.targetScore
            });
        }

        if (dailyChallengeStreak) {
            dailyChallengeStreak.textContent = t("daily.streak", {
                count: progress.currentStreak
            });
        }

        if (dailyChallengeBestStreak) {
            dailyChallengeBestStreak.textContent = t("daily.bestStreak", {
                count: progress.bestStreak
            });
        }

        if (dailyChallengePlayButton) {
            dailyChallengePlayButton.textContent = challenge.completed
                ? t("daily.cta.replay")
                : t("daily.cta.play");
            dailyChallengePlayButton.classList.toggle(
                "primary-button",
                !challenge.completed
            );
            dailyChallengePlayButton.classList.toggle(
                "secondary-button",
                Boolean(challenge.completed)
            );
        }
    }

    function renderAchievementsModal() {
        const manager = window.MiniArcadeAchievements;

        if (!manager || !achievementsList) {
            return;
        }

        const summary = manager.getSummary();
        const items = manager.getAll();

        if (achievementsSummaryText) {
            achievementsSummaryText.textContent = t("achievements.summary", {
                unlocked: summary.unlocked,
                total: summary.total,
                percent: summary.percentage
            });
        }

        if (achievementsProgressBar) {
            achievementsProgressBar.setAttribute(
                "aria-valuemax",
                String(summary.total)
            );
            achievementsProgressBar.setAttribute(
                "aria-valuenow",
                String(summary.unlocked)
            );
        }

        if (achievementsProgressFill) {
            achievementsProgressFill.style.width = `${summary.percentage}%`;
        }

        achievementsList.innerHTML = "";

        items.forEach(item => {
            const card = document.createElement("div");
            card.className = item.unlocked
                ? "achievement-card is-unlocked"
                : "achievement-card";
            card.setAttribute("role", "listitem");

            const icon = document.createElement("div");
            icon.className = "achievement-card-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.textContent = item.icon;

            const body = document.createElement("div");
            body.className = "achievement-card-body";

            const title = document.createElement("h3");
            title.className = "achievement-card-title";
            title.textContent = item.title;

            const desc = document.createElement("p");
            desc.className = "achievement-card-desc";
            desc.textContent = item.description;

            const meta = document.createElement("div");
            meta.className = "achievement-card-meta";

            const pill = document.createElement("span");
            pill.className = item.unlocked
                ? "achievement-status-pill achievement-status-pill--unlocked"
                : "achievement-status-pill achievement-status-pill--locked";
            pill.textContent = item.unlocked
                ? t("achievements.status.unlocked")
                : t("achievements.status.locked", {
                      current: item.current,
                      target: item.target
                  });
            meta.appendChild(pill);

            if (item.unlocked && item.unlockedAt) {
                const dateEl = document.createElement("span");
                dateEl.className = "achievement-date";
                dateEl.textContent = t("achievements.unlockedAt", {
                    date: formatStatsTimestamp(item.unlockedAt)
                });
                meta.appendChild(dateEl);
            }

            body.appendChild(title);
            body.appendChild(desc);
            body.appendChild(meta);

            card.appendChild(icon);
            card.appendChild(body);
            achievementsList.appendChild(card);
        });
    }

    function openAchievementsModal(options = {}) {
        if (!achievementsModal) {
            return;
        }

        captureModalTrigger(
            achievementsModal,
            options.triggerElement || achievementsButton
        );
        playAudioEffect("playClick");
        closeSortMenu();
        renderAchievementsModal();

        achievementsModal.classList.remove("hidden");
        achievementsModal.classList.add("is-open");
        syncModalOpenBodyClass();

        const body = achievementsModal.querySelector(".achievements-body");
        if (body) {
            body.scrollTop = 0;
        }

        achievementsOpenedByKeyboard = Boolean(options.byKeyboard);
        focusModalContainer(
            achievementsModal,
            achievementsOpenedByKeyboard ? closeAchievementsButton : null
        );
    }

    function closeAchievementsModal() {
        if (!isAchievementsModalOpen()) {
            return;
        }

        playAudioEffect("playClick");

        achievementsModal.classList.add("hidden");
        achievementsModal.classList.remove("is-open");
        syncModalOpenBodyClass();

        restoreModalFocus(achievementsModal, achievementsButton);
        achievementsOpenedByKeyboard = false;
    }

    /* =========================================
       Settings Modal & Backup
       ========================================= */

    function setSettingsBackupFeedback(message, tone = "") {
        if (!settingsBackupFeedback) {
            return;
        }

        settingsBackupFeedback.textContent = message;
        settingsBackupFeedback.classList.remove(
            "settings-feedback--success",
            "settings-feedback--error"
        );

        if (tone === "success") {
            settingsBackupFeedback.classList.add("settings-feedback--success");
        } else if (tone === "error") {
            settingsBackupFeedback.classList.add("settings-feedback--error");
        }

        settingsBackupFeedback.hidden = !message;
    }

    function renderSettingsModal() {
        if (settingsThemeControl) {
            settingsThemeControl
                .querySelectorAll("[data-theme-option]")
                .forEach(btn => {
                    const isSelected =
                        btn.getAttribute("data-theme-option") ===
                        themePreference;
                    btn.setAttribute("aria-checked", String(isSelected));
                });
        }

        if (settingsReducedMotionToggle) {
            settingsReducedMotionToggle.checked = reducedMotionEnabled;
        }

        const audio = window.MiniArcadeAudio;
        const audioSupported =
            Boolean(audio) &&
            (typeof audio.isSupported !== "function" || audio.isSupported());
        const muted =
            audio && typeof audio.isMuted === "function"
                ? Boolean(audio.isMuted())
                : false;
        const volume =
            audio && typeof audio.getVolume === "function"
                ? audio.getVolume()
                : 0.7;
        const volumePercent = Math.round(volume * 100);

        if (settingsSoundToggle) {
            settingsSoundToggle.checked = !muted;
            settingsSoundToggle.disabled = !audioSupported;
        }

        if (settingsVolumeSlider) {
            settingsVolumeSlider.value = String(volumePercent);
            settingsVolumeSlider.disabled = !audioSupported || muted;
        }

        if (settingsVolumeValue) {
            settingsVolumeValue.textContent = `${volumePercent}%`;
        }

        if (settingsAudioUnsupported) {
            settingsAudioUnsupported.hidden = audioSupported;
        }

        if (settingsLanguageControl) {
            const activeLang =
                window.MiniArcadeI18n &&
                typeof window.MiniArcadeI18n.getLanguage === "function"
                    ? window.MiniArcadeI18n.getLanguage()
                    : "zh-Hant";

            settingsLanguageControl
                .querySelectorAll("[data-lang-option]")
                .forEach(btn => {
                    const isSelected =
                        btn.getAttribute("data-lang-option") === activeLang;
                    btn.setAttribute("aria-checked", String(isSelected));
                });
        }
    }

    function openSettingsModal(options = {}) {
        if (!settingsModal) {
            return;
        }

        captureModalTrigger(settingsModal, options.triggerElement || settingsButton);
        playAudioEffect("playClick");
        closeSortMenu();
        setSettingsBackupFeedback("");
        renderSettingsModal();

        settingsModal.classList.remove("hidden");
        settingsModal.classList.add("is-open");
        syncModalOpenBodyClass();

        const settingsBody = settingsModal.querySelector(".settings-body");
        if (settingsBody) {
            settingsBody.scrollTop = 0;
        }

        settingsOpenedByKeyboard = Boolean(options.byKeyboard);
        focusModalContainer(
            settingsModal,
            settingsOpenedByKeyboard ? closeSettingsButton : null
        );
    }

    function closeSettingsModal(options = {}) {
        if (!isSettingsModalOpen()) {
            return;
        }

        if (!options.silent) {
            playAudioEffect("playClick");
        }

        settingsModal.classList.add("hidden");
        settingsModal.classList.remove("is-open");
        syncModalOpenBodyClass();

        if (!options.skipRestoreFocus) {
            restoreModalFocus(settingsModal, settingsButton);
        } else {
            modalTriggerMap.delete(settingsModal);
        }

        settingsOpenedByKeyboard = false;
    }

    function handleExportBackup() {
        playAudioEffect("playClick");

        if (
            !window.MiniArcadeStorage ||
            typeof window.MiniArcadeStorage.exportAllData !== "function"
        ) {
            return;
        }

        const payload = window.MiniArcadeStorage.exportAllData();
        const json = JSON.stringify(payload, null, 2);
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const filename = `honeycat-arcade-backup-${yyyy}-${mm}-${dd}.json`;

        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();

        window.setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);

        const count = Object.keys(payload.data || {}).length;
        setSettingsBackupFeedback(
            t("settings.backup.exportSuccess", { count }),
            "success"
        );
    }

    function applyImportedBackupPayload(rawContent) {
        if (
            !window.MiniArcadeStorage ||
            typeof window.MiniArcadeStorage.importAllData !== "function"
        ) {
            return;
        }

        const result = window.MiniArcadeStorage.importAllData(rawContent);

        if (!result || !result.ok) {
            const errorKey =
                result && result.error
                    ? `backup.error.${result.error}`
                    : "backup.error.INVALID_FORMAT";
            const reason = t(errorKey);
            setSettingsBackupFeedback(
                t("settings.backup.importError", { reason }),
                "error"
            );
            return;
        }

        syncAllSettingsFromStorage();

        if (
            window.MiniArcadeAchievements &&
            typeof window.MiniArcadeAchievements.evaluate === "function"
        ) {
            window.MiniArcadeAchievements.evaluate({}, { silent: true });
        }

        renderCategoryFilterBar();
        renderHeroActions();
        renderGameLibrary();

        if (isStatsModalOpen()) {
            renderStatsModal();
        }

        setSettingsBackupFeedback(
            t("settings.backup.importSuccess", {
                count: result.importedCount || 0
            }),
            "success"
        );
    }

    function handleImportBackupFile(event) {
        const input = event.target;
        const file = input && input.files ? input.files[0] : null;

        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            applyImportedBackupPayload(String(reader.result || ""));
        };
        reader.onerror = () => {
            setSettingsBackupFeedback(t("settings.backup.readError"), "error");
        };
        reader.readAsText(file);
    }

    /* =========================================
       Theme & Reduced Motion
       ========================================= */

    function getSystemTheme() {
        return window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
    }

    function getSystemReducedMotion() {
        return Boolean(
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        );
    }

    function initializeReducedMotion() {
        const saved =
            MiniArcadeStorage.getSetting(REDUCED_MOTION_SETTING);

        if (saved === "true" || saved === "false") {
            applyReducedMotion(saved === "true", { persist: false });
            return;
        }

        applyReducedMotion(getSystemReducedMotion(), { persist: false });
    }

    function applyReducedMotion(enabled, options = {}) {
        const shouldPersist = options.persist !== false;
        reducedMotionEnabled = Boolean(enabled);

        if (reducedMotionEnabled) {
            document.documentElement.dataset.reducedMotion = "true";
        } else {
            delete document.documentElement.dataset.reducedMotion;
        }

        if (shouldPersist) {
            MiniArcadeStorage.setSetting(
                REDUCED_MOTION_SETTING,
                reducedMotionEnabled ? "true" : "false"
            );
        }

        renderSettingsModal();
    }

    function initializeTheme() {
        const savedTheme =
            MiniArcadeStorage.getSetting(THEME_SETTING);

        if (
            savedTheme === "dark" ||
            savedTheme === "light" ||
            savedTheme === "system"
        ) {
            applyThemePreference(savedTheme, { persist: false });
        } else {
            applyThemePreference("system", { persist: false });
        }

        if (typeof window.matchMedia === "function") {
            const mediaQuery = window.matchMedia(
                "(prefers-color-scheme: dark)"
            );
            const handleSystemThemeChange = () => {
                if (themePreference === "system") {
                    applyResolvedTheme(getSystemTheme());
                }
            };

            if (typeof mediaQuery.addEventListener === "function") {
                mediaQuery.addEventListener("change", handleSystemThemeChange);
            } else if (typeof mediaQuery.addListener === "function") {
                mediaQuery.addListener(handleSystemThemeChange);
            }
        }
    }

    function syncThemeButtonLabels() {
        if (!themeButton) {
            return;
        }

        const resolvedTheme = document.documentElement.dataset.theme;
        themeButton.textContent = resolvedTheme === "dark" ? "☀" : "◐";
        themeButton.setAttribute(
            "aria-label",
            resolvedTheme === "dark"
                ? t("header.themeToLight")
                : t("header.themeToDark")
        );
    }

    function applyResolvedTheme(resolvedTheme) {
        document.documentElement.dataset.theme = resolvedTheme;
        syncThemeButtonLabels();

        /*
         * 如果目前正在玩遊戲，
         * 主題切換後立即重繪。
         */
        if (
            currentGameInstance &&
            typeof currentGameInstance.refresh === "function"
        ) {
            currentGameInstance.refresh();
        }
    }

    function applyThemePreference(mode, options = {}) {
        const shouldPersist = options.persist !== false;
        const normalizedMode =
            mode === "light" || mode === "dark" || mode === "system"
                ? mode
                : "system";

        themePreference = normalizedMode;

        if (shouldPersist) {
            MiniArcadeStorage.setSetting(THEME_SETTING, normalizedMode);
        }

        const resolvedTheme =
            normalizedMode === "system" ? getSystemTheme() : normalizedMode;
        applyResolvedTheme(resolvedTheme);
        renderSettingsModal();
    }

    function toggleTheme() {

        playAudioEffect("playClick");

        const currentTheme =
            document.documentElement.dataset.theme;

        applyThemePreference(
            currentTheme === "dark"
                ? "light"
                : "dark",
            { persist: true }
        );
    }

    /* =========================================
       Audio
       ========================================= */

    function playAudioEffect(effectName) {
        const audio = window.MiniArcadeAudio;

        if (!audio || typeof audio[effectName] !== "function") {
            return;
        }

        audio[effectName]();
    }

    function initializeAudioControls() {
        updateMuteButton();
    }

    function updateMuteButton() {
        if (!muteButton) {
            return;
        }

        const audio = window.MiniArcadeAudio;
        const muted =
            audio && typeof audio.isMuted === "function"
                ? Boolean(audio.isMuted())
                : false;

        muteButton.setAttribute("aria-pressed", String(muted));
        muteButton.classList.toggle("is-muted", muted);

        const label = muted ? t("header.muteOff") : t("header.muteOn");
        muteButton.setAttribute("aria-label", label);
        muteButton.setAttribute("title", label);
    }

    function toggleMute() {
        const audio = window.MiniArcadeAudio;

        if (!audio || typeof audio.toggleMute !== "function") {
            return;
        }

        const muted = audio.toggleMute();
        updateMuteButton();
        renderSettingsModal();

        if (!muted) {
            playAudioEffect("playClick");
        }
    }

    /* =========================================
       Fullscreen
       ========================================= */

    function getFullscreenElement() {
        return (
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            null
        );
    }

    async function toggleFullscreen(
        element = document.documentElement
    ) {

        try {

            if (getFullscreenElement() === element) {

                const exitFullscreen =
                    document.exitFullscreen ||
                    document.webkitExitFullscreen;

                if (typeof exitFullscreen !== "function") {
                    console.warn(
                        "Honeycat Arcade：此瀏覽器不支援退出全螢幕。"
                    );

                    return;
                }

                await exitFullscreen.call(document);

            } else {

                const requestFullscreen =
                    element.requestFullscreen ||
                    element.webkitRequestFullscreen;

                if (typeof requestFullscreen !== "function") {
                    console.warn(
                        "Honeycat Arcade：此瀏覽器不支援全螢幕。"
                    );

                    return;
                }

                await requestFullscreen.call(element);
            }

        } catch (error) {

            console.warn(
                "Honeycat Arcade：無法切換全螢幕。",
                error
            );
        }
    }

    async function exitFullscreenIfNeeded() {

        while (getFullscreenElement()) {

            const exitFullscreen =
                document.exitFullscreen ||
                document.webkitExitFullscreen;

            if (typeof exitFullscreen !== "function") {
                console.warn(
                    "Honeycat Arcade：此瀏覽器不支援退出全螢幕。"
                );

                return;
            }

            try {
                await exitFullscreen.call(document);
            } catch (error) {
                console.warn(
                    "Honeycat Arcade：無法退出全螢幕。",
                    error
                );
                return;
            }
        }
    }

    /* =========================================
       Button Events
       ========================================= */

    function initializeButtons() {

        /* Hero 快捷啟動 */

        if (continueGameButton) {
            continueGameButton.addEventListener(
                "click",
                () => {
                    playAudioEffect("playClick");

                    const lastPlayedGame = getLastPlayedGame();

                    if (lastPlayedGame) {
                        openGame(lastPlayedGame, {
                            skipClickSound: true
                        });
                    } else {
                        renderHeroActions();
                    }
                }
            );
        }

        if (randomGameButton) {
            randomGameButton.addEventListener(
                "click",
                () => {
                    playAudioEffect("playClick");

                    if (games.length === 0) {
                        return;
                    }

                    const randomIndex = Math.floor(
                        Math.random() * games.length
                    );

                    openGame(games[randomIndex], {
                        skipClickSound: true
                    });
                }
            );
        }

        /* 音效 */

        if (muteButton) {
            muteButton.addEventListener(
                "click",
                toggleMute
            );
        }

        /* 主題 */

        themeButton.addEventListener(
            "click",
            toggleTheme
        );

        /* 網頁全螢幕 */

        fullscreenButton.addEventListener(
            "click",
            () => {
                playAudioEffect("playClick");
                toggleFullscreen();
            }
        );

        /* 遊戲全螢幕 */

        gameFullscreenButton.addEventListener(
            "click",
            () => {
                playAudioEffect("playClick");

                const gameWindow =
                    document.querySelector(
                        ".game-window"
                    );

                if (gameWindow) {
                    toggleFullscreen(gameWindow);
                }

                gameFullscreenButton.blur();
            }
        );

        /* 複製遊戲連結 */

        if (copyGameLinkButton) {
            copyGameLinkButton.addEventListener(
                "click",
                handleCopyGameLinkClick
            );
        }

        /* 關閉遊戲 */

        closeGameButton.addEventListener(
            "click",
            () => closeGame()
        );

        /* 點擊遊戲視窗外的背景 */

        gameModal.addEventListener(
            "click",
            event => {
                if (isEmbedMode() && currentGame) {
                    return;
                }

                if (
                    event.target === gameModal ||
                    event.target ===
                        gameModal.querySelector(
                            ".modal-backdrop"
                        )
                ) {

                    closeGame();
                }
            }
        );

        /* 暫停 */

        pauseButton.addEventListener(
            "click",
            togglePause
        );

        /* 重新開始 */

        restartButton.addEventListener(
            "click",
            restartGame
        );

        /* 遊戲說明 */

        instructionsButton.addEventListener(
            "click",
            showInstructions
        );

        /* 關閉說明 */

        closeInstructionsButton.addEventListener(
            "click",
            hideInstructions
        );

        dismissGameStatusButton.addEventListener(
            "click",
            () => {
                playAudioEffect("playClick");
                dismissGameStatus();
            }
        );

        /* 點擊說明背景 */

        instructionsModal.addEventListener(
            "click",
            event => {

                if (
                    event.target ===
                        instructionsModal ||
                    event.target ===
                        instructionsModal.querySelector(
                            ".modal-backdrop"
                        )
                ) {

                    hideInstructions();
                }
            }
        );

        /* 歷史統計與資料重置 */

        if (statsButton) {
            statsButton.addEventListener(
                "click",
                event => {
                    openStatsModal({
                        byKeyboard: event.detail === 0
                    });
                }
            );
        }

        if (closeStatsButton) {
            closeStatsButton.addEventListener(
                "click",
                closeStatsModal
            );
        }

        if (statsModal) {
            statsModal.addEventListener(
                "click",
                event => {
                    if (
                        event.target === statsModal ||
                        event.target ===
                            statsModal.querySelector(
                                ".modal-backdrop"
                            )
                    ) {
                        closeStatsModal();
                    }
                }
            );

            statsModal.addEventListener(
                "keydown",
                event => {
                    if (event.key !== "Escape") {
                        event.stopPropagation();
                    }
                }
            );
        }

        if (statsGameTabs) {
            statsGameTabs.addEventListener(
                "click",
                event => {
                    const tab = event.target instanceof Element
                        ? event.target.closest("[data-game-id]")
                        : null;

                    if (!tab) {
                        return;
                    }

                    playAudioEffect("playClick");
                    selectStatsGame(tab.dataset.gameId, {
                        focusTab: event.detail === 0
                    });
                }
            );

            statsGameTabs.addEventListener(
                "keydown",
                event => {
                    const tabs = Array.from(
                        statsGameTabs.querySelectorAll("[data-game-id]")
                    );

                    if (tabs.length === 0) {
                        return;
                    }

                    const currentIndex = tabs.indexOf(
                        document.activeElement
                    );
                    let nextIndex = -1;

                    if (event.key === "ArrowRight") {
                        nextIndex =
                            currentIndex >= 0
                                ? (currentIndex + 1) % tabs.length
                                : 0;
                    } else if (event.key === "ArrowLeft") {
                        nextIndex =
                            currentIndex >= 0
                                ? (currentIndex - 1 + tabs.length) % tabs.length
                                : tabs.length - 1;
                    } else if (event.key === "Home") {
                        nextIndex = 0;
                    } else if (event.key === "End") {
                        nextIndex = tabs.length - 1;
                    }

                    if (nextIndex < 0) {
                        return;
                    }

                    event.preventDefault();
                    playAudioEffect("playClick");
                    selectStatsGame(tabs[nextIndex].dataset.gameId, {
                        focusTab: true
                    });
                }
            );
        }

        if (resetSingleGameButton) {
            resetSingleGameButton.addEventListener(
                "click",
                event => {
                    playAudioEffect("playClick");
                    showResetConfirmation("single", {
                        byKeyboard: event.detail === 0
                    });
                }
            );
        }

        if (resetAllDataButton) {
            resetAllDataButton.addEventListener(
                "click",
                event => {
                    playAudioEffect("playClick");
                    showResetConfirmation("all", {
                        byKeyboard: event.detail === 0
                    });
                }
            );
        }

        if (confirmResetButton) {
            confirmResetButton.addEventListener(
                "click",
                executePendingStatsReset
            );
        }

        if (cancelResetButton) {
            cancelResetButton.addEventListener(
                "click",
                () => {
                    playAudioEffect("playClick");
                    hideResetConfirmation();
                }
            );
        }

        if (achievementsButton) {
            achievementsButton.addEventListener("click", event => {
                openAchievementsModal({ byKeyboard: event.detail === 0 });
            });
        }

        if (closeAchievementsButton) {
            closeAchievementsButton.addEventListener("click", () => {
                closeAchievementsModal();
            });
        }

        if (achievementsModal) {
            const achievementsBackdrop =
                achievementsModal.querySelector(".modal-backdrop");

            if (achievementsBackdrop) {
                achievementsBackdrop.addEventListener("click", () => {
                    closeAchievementsModal();
                });
            }

            achievementsModal.addEventListener("keydown", event => {
                if (event.key !== "Escape") {
                    event.stopPropagation();
                }
            });
        }

        if (dailyChallengePlayButton) {
            dailyChallengePlayButton.addEventListener("click", () => {
                const daily = window.MiniArcadeDailyChallenge;
                const challenge =
                    daily && typeof daily.getTodayChallenge === "function"
                        ? daily.getTodayChallenge(games)
                        : null;

                if (!challenge) {
                    return;
                }

                const targetGame = findGameById(challenge.gameId);

                if (targetGame) {
                    openGame(targetGame);
                }
            });
        }

        if (settingsButton) {
            settingsButton.addEventListener("click", event => {
                openSettingsModal({ byKeyboard: event.detail === 0 });
            });
        }

        if (closeSettingsButton) {
            closeSettingsButton.addEventListener("click", () => {
                closeSettingsModal();
            });
        }

        if (settingsModal) {
            const settingsBackdrop =
                settingsModal.querySelector(".modal-backdrop");

            if (settingsBackdrop) {
                settingsBackdrop.addEventListener("click", () => {
                    closeSettingsModal();
                });
            }

            settingsModal.addEventListener("keydown", event => {
                if (event.key !== "Escape") {
                    event.stopPropagation();
                }
            });
        }

        if (settingsThemeControl) {
            settingsThemeControl.addEventListener("click", event => {
                const option =
                    event.target instanceof Element
                        ? event.target.closest("[data-theme-option]")
                        : null;

                if (!option) {
                    return;
                }

                const mode = option.getAttribute("data-theme-option");
                if (mode === "system" || mode === "light" || mode === "dark") {
                    playAudioEffect("playClick");
                    applyThemePreference(mode, { persist: true });
                }
            });
        }

        if (settingsReducedMotionToggle) {
            settingsReducedMotionToggle.addEventListener("change", () => {
                playAudioEffect("playClick");
                applyReducedMotion(settingsReducedMotionToggle.checked, {
                    persist: true
                });
            });
        }

        if (settingsSoundToggle) {
            settingsSoundToggle.addEventListener("change", () => {
                const audio = window.MiniArcadeAudio;

                if (audio && typeof audio.setMuted === "function") {
                    const nextMuted = !settingsSoundToggle.checked;
                    audio.setMuted(nextMuted);
                    updateMuteButton();
                    renderSettingsModal();

                    if (!nextMuted) {
                        playAudioEffect("playClick");
                    }
                }
            });
        }

        if (settingsVolumeSlider) {
            settingsVolumeSlider.addEventListener("input", () => {
                const audio = window.MiniArcadeAudio;
                const percent = Number(settingsVolumeSlider.value);

                if (!Number.isFinite(percent)) {
                    return;
                }

                if (audio && typeof audio.setVolume === "function") {
                    audio.setVolume(percent / 100);
                }

                if (settingsVolumeValue) {
                    settingsVolumeValue.textContent = `${Math.round(percent)}%`;
                }
            });

            settingsVolumeSlider.addEventListener("change", () => {
                playAudioEffect("playClick");
            });
        }

        if (settingsLanguageControl) {
            settingsLanguageControl.addEventListener("click", event => {
                const option =
                    event.target instanceof Element
                        ? event.target.closest("[data-lang-option]")
                        : null;

                if (!option) {
                    return;
                }

                const lang = option.getAttribute("data-lang-option");
                if (
                    lang &&
                    window.MiniArcadeI18n &&
                    typeof window.MiniArcadeI18n.setLanguage === "function"
                ) {
                    playAudioEffect("playClick");
                    window.MiniArcadeI18n.setLanguage(lang, { persist: true });
                }
            });
        }

        if (exportBackupButton) {
            exportBackupButton.addEventListener("click", handleExportBackup);
        }

        if (importBackupButton && importBackupInput) {
            importBackupButton.addEventListener("click", () => {
                playAudioEffect("playClick");
                importBackupInput.value = "";
                importBackupInput.click();
            });

            importBackupInput.addEventListener("change", handleImportBackupFile);
        }

        if (openStatsFromSettingsButton) {
            openStatsFromSettingsButton.addEventListener("click", event => {
                const byKeyboard = event.detail === 0;
                closeSettingsModal({ silent: true, skipRestoreFocus: true });
                openStatsModal({ byKeyboard });
            });
        }

        /* 遊戲進行中避免手機長按或拖曳誤觸文字選取與系統選單 */

        function isEditableElement(target) {
            return (
                target instanceof HTMLElement &&
                (
                    target.isContentEditable ||
                    Boolean(target.closest("input, textarea, select"))
                )
            );
        }

        gameModal.addEventListener("selectstart", event => {
            if (isEditableElement(event.target)) {
                return;
            }

            event.preventDefault();
        });

        gameContainer.addEventListener("contextmenu", event => {
            if (isEditableElement(event.target)) {
                return;
            }

            event.preventDefault();
        });

        /* 指標點擊按鈕或遊戲畫布後自動移除焦點，避免後續按鍵亮起焦點框或按空白鍵誤觸 */

        function isPointerBlurTarget(element) {
            return (
                element instanceof HTMLButtonElement ||
                element instanceof HTMLCanvasElement
            );
        }

        function shouldPreservePointerFocus(element) {
            if (!isPointerBlurTarget(element)) {
                return false;
            }

            if (
                element.classList.contains("sort-menu-option") &&
                gameSortMenu &&
                !gameSortMenu.hidden
            ) {
                return true;
            }

            return false;
        }

        let lastPointerDownTarget = null;

        document.addEventListener(
            "pointerdown",
            event => {
                lastPointerDownTarget =
                    event.target instanceof Element
                        ? event.target.closest("button, canvas")
                        : null;
            },
            true
        );

        document.addEventListener(
            "keydown",
            () => {
                lastPointerDownTarget = null;
            },
            true
        );

        document.addEventListener(
            "click",
            event => {
                const clickedTarget =
                    event.target instanceof Element
                        ? event.target.closest("button, canvas")
                        : null;
                const isPointerClick =
                    event.detail > 0 ||
                    (
                        clickedTarget !== null &&
                        clickedTarget === lastPointerDownTarget
                    );

                lastPointerDownTarget = null;

                if (!isPointerClick) {
                    return;
                }

                if (
                    isPointerBlurTarget(clickedTarget) &&
                    !shouldPreservePointerFocus(clickedTarget)
                ) {
                    clickedTarget.blur();
                }

                if (
                    isPointerBlurTarget(document.activeElement) &&
                    !shouldPreservePointerFocus(document.activeElement)
                ) {
                    document.activeElement.blur();
                }
            }
        );

        function handlePointerTargetRelease() {
            const pressedTarget = lastPointerDownTarget;

            if (
                isPointerBlurTarget(pressedTarget) &&
                !shouldPreservePointerFocus(pressedTarget)
            ) {
                window.setTimeout(() => {
                    if (
                        document.activeElement === pressedTarget &&
                        !shouldPreservePointerFocus(pressedTarget)
                    ) {
                        pressedTarget.blur();
                    }
                }, 0);
            }
        }

        document.addEventListener("pointerup", handlePointerTargetRelease);
        document.addEventListener("pointercancel", handlePointerTargetRelease);

        /* 切分頁／視窗失焦自動暫停 */

        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                autoPauseCurrentGame();
            }
        });

        window.addEventListener("blur", event => {
            if (event.target && event.target !== window) {
                return;
            }

            autoPauseCurrentGame();
        });

        /* 說明、設定或統計視窗開啟時攔截遊戲鍵盤輸入 */

        function isTetrisKeyBindingListening() {
            return Boolean(
                gameContainer &&
                gameContainer.querySelector(
                    ".tetris-key-binding.is-listening"
                )
            );
        }

        function isHelpShortcutEvent(event) {
            return (
                event.key === "?" ||
                event.key === "？" ||
                (event.code === "Slash" && event.shiftKey)
            );
        }

        function getNormalizedShortcutKey(event) {
            if (
                window.MiniArcadeUtils &&
                typeof window.MiniArcadeUtils.normalizeKeyboardKey ===
                    "function"
            ) {
                return window.MiniArcadeUtils.normalizeKeyboardKey(event);
            }

            return typeof event.key === "string"
                ? event.key.toLowerCase()
                : "";
        }

        window.addEventListener(
            "keydown",
            event => {
                if (event.key === "Tab" && handleModalFocusTrapKey(event)) {
                    return;
                }

                if (isInstructionsOpen()) {
                    if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        hideInstructions();
                        return;
                    }

                    if (
                        !event.repeat &&
                        !event.isComposing &&
                        !event.ctrlKey &&
                        !event.altKey &&
                        !event.metaKey &&
                        !isEditableElement(event.target) &&
                        isHelpShortcutEvent(event)
                    ) {
                        event.preventDefault();
                        event.stopPropagation();
                        hideInstructions();
                        return;
                    }

                    event.stopPropagation();
                    return;
                }

                if (isAchievementsModalOpen()) {
                    if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        closeAchievementsModal();
                        return;
                    }

                    if (
                        !(event.target instanceof Node) ||
                        !achievementsModal.contains(event.target)
                    ) {
                        event.stopPropagation();
                    }

                    return;
                }

                if (isSettingsModalOpen()) {
                    if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        closeSettingsModal();
                        return;
                    }

                    if (
                        !(event.target instanceof Node) ||
                        !settingsModal.contains(event.target)
                    ) {
                        event.stopPropagation();
                    }

                    return;
                }

                if (isStatsModalOpen()) {
                    if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        closeStatsModal();
                        return;
                    }

                    if (
                        !(event.target instanceof Node) ||
                        !statsModal.contains(event.target)
                    ) {
                        event.stopPropagation();
                    }
                }
            },
            true
        );

        /* 遊戲結束重開按鍵 */

        document.addEventListener(
            "keydown",
            event => {
                const normalizedKey = getNormalizedShortcutKey(event);
                const restartKeys =
                    currentGame
                        ? getGameOverRestartKeys(currentGame.id)
                        : [];

                if (
                    currentGameIsOver &&
                    !event.defaultPrevented &&
                    !event.isComposing &&
                    !event.ctrlKey &&
                    !event.altKey &&
                    !event.metaKey &&
                    restartKeys.includes(normalizedKey) &&
                    !event.repeat &&
                    gameModal.classList.contains("is-open") &&
                    !isInstructionsOpen() &&
                    !isAchievementsModalOpen() &&
                    !isSettingsModalOpen() &&
                    !isStatsModalOpen() &&
                    !isTetrisKeyBindingListening() &&
                    !isEditableElement(event.target)
                ) {
                    event.preventDefault();
                    restartGame();
                }
            }
        );

        /* 統一平台快捷鍵（須於 handleUnhandledGameKey 之前註冊） */

        function handlePlatformShortcutKey(event) {
            if (
                gameStatusSource === "autoPause" &&
                currentGameInstance &&
                !isGamePausedForAutoPause()
            ) {
                clearAutoPauseStatus();
            }

            if (
                event.defaultPrevented ||
                event.isComposing ||
                event.ctrlKey ||
                event.altKey ||
                event.metaKey ||
                event.repeat ||
                isEditableElement(event.target) ||
                isTetrisKeyBindingListening()
            ) {
                return;
            }

            const isGameOpen =
                Boolean(currentGame) &&
                gameModal.classList.contains("is-open");

            if (event.key === "Escape") {
                if (isInstructionsOpen()) {
                    event.preventDefault();
                    hideInstructions();
                    return;
                }

                if (isAchievementsModalOpen()) {
                    event.preventDefault();
                    closeAchievementsModal();
                    return;
                }

                if (isSettingsModalOpen()) {
                    event.preventDefault();
                    closeSettingsModal();
                    return;
                }

                if (isStatsModalOpen()) {
                    event.preventDefault();
                    closeStatsModal();
                    return;
                }

                if (
                    isGameOpen &&
                    !getFullscreenElement() &&
                    !isEmbedMode()
                ) {
                    event.preventDefault();
                    closeGame();
                }

                return;
            }

            if (
                !isGameOpen ||
                isAchievementsModalOpen() ||
                isSettingsModalOpen() ||
                isStatsModalOpen()
            ) {
                return;
            }

            if (isHelpShortcutEvent(event)) {
                event.preventDefault();

                if (isInstructionsOpen()) {
                    hideInstructions();
                } else {
                    showInstructions();
                }

                return;
            }

            if (isInstructionsOpen()) {
                return;
            }

            const normalizedKey = getNormalizedShortcutKey(event);

            if (normalizedKey === "p") {
                if (!currentGameIsOver) {
                    event.preventDefault();
                    togglePause();
                }
                return;
            }

            if (normalizedKey === "r") {
                event.preventDefault();
                restartGame();
            }
        }

        window.addEventListener(
            "keydown",
            handlePlatformShortcutKey
        );

        window.addEventListener(
            "keydown",
            handleUnhandledGameKey
        );
    }

    /* =========================================
       Service Worker
       ========================================= */

    function registerServiceWorker() {

        if (
            !("serviceWorker" in navigator) ||
            window.location.protocol === "file:"
        ) {
            return;
        }

        const register = () => {
            navigator.serviceWorker
                .register("./sw.js", { updateViaCache: "none" })
                .catch(error => {
                    console.warn(
                        "Honeycat Arcade：無法註冊 Service Worker。",
                        error
                    );
                });
        };

        if (document.readyState === "complete") {
            register();
        } else {
            window.addEventListener(
                "load",
                register,
                { once: true }
            );
        }
    }

    /* =========================================
       Start Application
       ========================================= */

    initializeApp();

})();
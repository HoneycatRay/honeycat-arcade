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
       Game Registry
       ========================================= */

    const games = Object.values(
        window.MiniArcadeGames || {}
    );

    /* =========================================
       DOM
       ========================================= */

    const gameGrid =
        document.getElementById("gameGrid");

    const gameCount =
        document.getElementById("gameCount");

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

    /* =========================================
       State
       ========================================= */

    let currentGame = null;

    let currentGameInstance = null;

    const invalidActionThreshold = 3;
    const invalidActionWindow = 8000;
    const instructionHintDismissDelay = 3000;
    const copyStatusDisplayDelay = 2400;
    const copyStatusFadeDelay = 200;
    let invalidActionCount = 0;
    let firstInvalidActionAt = 0;
    let hasShownInstructionHint = false;
    let instructionHintDismissTimer = null;
    let hasReportedValidActionForHint = false;
    let copyStatusFadeTimer = null;
    let copyStatusHideTimer = null;
    let copyStatusRequestId = 0;
    let gameStatusSource = null;

    let currentGameIsOver = false;
    let pausedByInstructions = false;

    const THEME_SETTING = "theme";
    const SORT_MODE_SETTING = "sortMode";
    const SORT_DIRECTION_SETTING_PREFIX = "sortDirection:";
    const SORT_MODES = ["recent", "name", "category"];

    let sortMode =
        MiniArcadeStorage.getSetting(SORT_MODE_SETTING);

    if (!SORT_MODES.includes(sortMode)) {
        sortMode = "recent";
    }

    let sortDirection = getSavedSortDirection(sortMode);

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

        initializeTheme();

        initializeAudioControls();

        initializeGameSorting();

        renderGameLibrary();

        initializeButtons();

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
       Game Library
       ========================================= */

    function renderGameLibrary() {

        gameGrid.innerHTML = "";

        gameCount.textContent =
            `${games.length} 款遊戲`;

        getSortedGames().forEach(game => {

            const card =
                createGameCard(game);

            gameGrid.appendChild(card);
        });
    }

    function getSortedGames() {
        return games
            .map((game, index) => ({
                game,
                index,
                lastPlayed: MiniArcadeStorage.getLastPlayed(game.id)
            }))
            .sort((first, second) => {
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

            sortDirectionButton.textContent =
                newestFirst ? "↓ 最新優先" : "↑ 最早優先";
            sortDirectionButton.setAttribute(
                "aria-label",
                newestFirst
                    ? "切換為最早遊玩優先"
                    : "切換為最近遊玩優先"
            );
            return;
        }

        const ascending = sortDirection === "asc";

        sortDirectionButton.textContent =
            ascending ? "↑ A 到 Z" : "↓ Z 到 A";
        sortDirectionButton.setAttribute(
            "aria-label",
            ascending
                ? "切換為 Z 到 A 排序"
                : "切換為 A 到 Z 排序"
        );
    }

    /**
     * 建立遊戲卡片
     */
    function createGameCard(game) {

        const card =
            document.createElement("article");

        card.className = "game-card";

        const bestScore =
            MiniArcadeStorage.getBestScore(
                game.id
            );

        card.innerHTML = `
            <div class="game-card-icon">
                ${game.icon}
            </div>

            <div class="game-card-content">

                <div class="game-card-category">
                    ${game.category}
                </div>

                <h3>
                    ${game.name}
                </h3>

                <p>
                    ${game.description}
                </p>

                <div class="game-card-footer">

                    <span>
                        最佳 ${bestScore}
                    </span>

                    <button
                        class="primary-button game-play-button"
                        type="button"
                    >
                        開始遊戲
                    </button>

                </div>

            </div>
        `;

        card.addEventListener(
            "click",
            () => openGame(game)
        );

        return card;
    }

    /* =========================================
       Open Game
       ========================================= */

    function openGame(game, options = {}) {

        if (!game || typeof game.launch !== "function") {
            console.error(
                "Honeycat Arcade：無法啟動遊戲。",
                game
            );

            return;
        }

        const fromUrl = Boolean(options && options.fromUrl);

        if (!fromUrl) {
            playAudioEffect("playClick");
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
        destroyCurrentGame();

        currentGame = game;
        currentGameIsOver = false;
        pausedByInstructions = false;
        resetGameStatus();

        gameTitle.textContent =
            game.name;

        updateScore(0);

        gameContainer.innerHTML = "";

        gameModal.classList.remove("hidden");
        gameModal.classList.add("is-open");

        document.body.classList.add(
            "modal-open"
        );

        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

        window.getSelection?.()?.removeAllRanges();

        currentGameInstance =
            game.launch(
                gameContainer,
                {
                    updateScore,
                    recordScore,
                    markGameInProgress,
                    reportInvalidAction,
                    reportValidAction,
                    audio: window.MiniArcadeAudio,
                    utils: window.MiniArcadeUtils
                }
            );

        MiniArcadeStorage.recordGamePlayed(game.id);
        renderGameLibrary();
        syncUrlForGame(game);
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

        if (
            !fromUrl &&
            (currentGame || gameModal.classList.contains("is-open"))
        ) {
            playAudioEffect("playClick");
        }

        destroyCurrentGame();
        resetGameStatus();

        if (isInstructionsOpen()) {
            instructionsModal.classList.add("hidden");
            instructionsModal.classList.remove("is-open");
        }

        currentGame = null;
        currentGameIsOver = false;
        pausedByInstructions = false;

        gameModal.classList.add("hidden");
        gameModal.classList.remove(
            "is-open"
        );

        document.body.classList.remove(
            "modal-open"
        );

        clearGameFromUrl();

        /*
         * 如果遊戲視窗正在全螢幕，
         * 關閉遊戲時一併退出。
         */
        exitFullscreenIfNeeded();
    }

    /* =========================================
       Score
       ========================================= */

    function updateScore(score) {

        gameScore.textContent =
            `分數 ${score}`;
    }

    function markGameInProgress() {
        currentGameIsOver = false;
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

        if (result && result.isNewBest && score > 0) {
            playAudioEffect("playNewBest");
        }

        /*
         * 如果創下新高，
         * 可以在之後加入動畫 / Toast。
         *
         * 目前先重新整理遊戲卡片。
         */
        renderGameLibrary();

        return result;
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

        clearCopyStatusTimers();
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

        const prefersReducedMotion =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (prefersReducedMotion) {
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
            showCopyLinkStatus("已複製遊戲連結", true);
        } else {
            showCopyLinkStatus(
                "複製失敗，請從網址列手動複製連結",
                false
            );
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
            clearCopyStatusTimers();

            if (copyGameLinkButton) {
                copyGameLinkButton.classList.remove("is-copied");
            }

            hasShownInstructionHint = true;
            hasReportedValidActionForHint = false;
            gameStatusSource = "instruction";
            gameStatus.classList.remove("is-fading");
            gameStatusMessage.textContent =
                "操作不太順利嗎？點擊「遊戲說明」查看操作方式。";
            gameStatus.hidden = false;
            instructionsButton.classList.add(
                "needs-attention"
            );
        }
    }

    function reportValidAction() {
        if (
            !hasShownInstructionHint ||
            hasReportedValidActionForHint
        ) {
            return;
        }

        hasReportedValidActionForHint = true;
        instructionHintDismissTimer = window.setTimeout(
            dismissInstructionHint,
            instructionHintDismissDelay
        );
    }

    function resetInvalidActionHint() {
        if (instructionHintDismissTimer !== null) {
            window.clearTimeout(instructionHintDismissTimer);
            instructionHintDismissTimer = null;
        }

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
        if (instructionHintDismissTimer !== null) {
            window.clearTimeout(instructionHintDismissTimer);
            instructionHintDismissTimer = null;
        }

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

        dismissInstructionHint();
    }

    function resetGameStatus() {
        copyStatusRequestId++;
        dismissCopyStatus();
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

    function isInstructionsOpen() {
        return instructionsModal.classList.contains("is-open");
    }

    function togglePause() {

        if (
            currentGameInstance &&
            typeof currentGameInstance.togglePause === "function"
        ) {

            currentGameInstance.togglePause();
            playAudioEffect("playPause");
        }

        if (document.activeElement === pauseButton) {
            pauseButton.blur();
        }
    }

    /* =========================================
       Instructions
       ========================================= */

    function showInstructions() {

        if (!currentGame) {
            return;
        }

        const wasAlreadyOpen = isInstructionsOpen();

        if (!wasAlreadyOpen) {
            playAudioEffect("playClick");
        }

        resetInvalidActionHint();

        instructionsContent.innerHTML =
            currentGame.instructions;

        instructionsModal.classList.remove("hidden");
        instructionsModal.classList.add(
            "is-open"
        );

        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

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

        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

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
       Theme
       ========================================= */

    function initializeTheme() {

        const savedTheme =
            MiniArcadeStorage.getSetting(
                THEME_SETTING
            );

        if (
            savedTheme === "dark" ||
            savedTheme === "light"
        ) {

            applyTheme(savedTheme);

            return;
        }

        const prefersDark =
            window.matchMedia(
                "(prefers-color-scheme: dark)"
            ).matches;

        applyTheme(
            prefersDark
                ? "dark"
                : "light"
        );
    }

    function applyTheme(theme) {

        document.documentElement.dataset.theme =
            theme;

        MiniArcadeStorage.setSetting(
            THEME_SETTING,
            theme
        );

        themeButton.textContent =
            theme === "dark"
                ? "☀"
                : "◐";

        themeButton.setAttribute(
            "aria-label",
            theme === "dark"
                ? "切換為淺色模式"
                : "切換為深色模式"
        );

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

    function toggleTheme() {

        playAudioEffect("playClick");

        const currentTheme =
            document.documentElement.dataset.theme;

        applyTheme(
            currentTheme === "dark"
                ? "light"
                : "dark"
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

        const label = muted ? "開啟音效" : "關閉音效";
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

        /* 說明視窗開啟時攔截遊戲鍵盤輸入 */

        window.addEventListener(
            "keydown",
            event => {
                if (!isInstructionsOpen()) {
                    return;
                }

                if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    hideInstructions();
                    return;
                }

                event.stopPropagation();
            },
            true
        );

        /* Escape */

        document.addEventListener(
            "keydown",
            event => {
                const normalizedKey =
                    window.MiniArcadeUtils &&
                    typeof window.MiniArcadeUtils.normalizeKeyboardKey === "function"
                        ? window.MiniArcadeUtils.normalizeKeyboardKey(event)
                        : event.key.toLowerCase();
                const restartKeys =
                    currentGame
                        ? getGameOverRestartKeys(currentGame.id)
                        : [];

                if (
                    currentGameIsOver &&
                    !event.ctrlKey &&
                    !event.altKey &&
                    !event.metaKey &&
                    restartKeys.includes(normalizedKey) &&
                    !event.repeat &&
                    gameModal.classList.contains("is-open") &&
                    !instructionsModal.classList.contains("is-open") &&
                    !gameContainer.querySelector(
                        ".tetris-key-binding.is-listening"
                    ) &&
                    !(
                        event.target instanceof HTMLElement &&
                        (
                            event.target.isContentEditable ||
                            event.target.closest(
                                "input, textarea, select"
                            )
                        )
                    )
                ) {
                    event.preventDefault();
                    restartGame();
                    return;
                }

                if (event.key !== "Escape") {
                    return;
                }

                if (
                    instructionsModal.classList.contains(
                        "is-open"
                    )
                ) {

                    hideInstructions();

                    return;
                }

                /*
                 * 如果正在遊戲全螢幕，
                 * Escape 交給瀏覽器處理。
                 */
            }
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
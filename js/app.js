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
    const newBestCelebrationDuration = 1400;
    const newBestParticleColors = [
        "#0071e3",
        "#f59e0b",
        "#34c759",
        "#af52de",
        "#ff9f0a",
        "#5ac8fa"
    ];
    let invalidActionCount = 0;
    let firstInvalidActionAt = 0;
    let hasShownInstructionHint = false;
    let instructionHintDismissTimer = null;
    let hasReportedValidActionForHint = false;
    let newBestCelebrationTimer = null;
    let gameStatusSource = null;

    let currentGameIsOver = false;
    let pausedByInstructions = false;
    let autoPausedFallback = false;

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
       Initialize
       ========================================= */

    function initializeApp() {

        initializeTheme();

        initializeAudioControls();

        initializeGameSorting();

        renderGameLibrary();

        initializeButtons();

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

    function openGame(game) {

        if (!game || typeof game.launch !== "function") {
            console.error(
                "Honeycat Arcade：無法啟動遊戲。",
                game
            );

            return;
        }

        playAudioEffect("playClick");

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
        autoPausedFallback = false;
        resetInvalidActionHint();
        resetNewBestCelebration();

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
                    utils: window.MiniArcadeUtils,
                    gamepad: window.MiniArcadeGamepad
                }
            );

        MiniArcadeStorage.recordGamePlayed(game.id);
        renderGameLibrary();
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

    function closeGame() {

        if (currentGame || gameModal.classList.contains("is-open")) {
            playAudioEffect("playClick");
        }

        destroyCurrentGame();
        resetInvalidActionHint();
        resetNewBestCelebration();

        currentGame = null;
        currentGameIsOver = false;
        pausedByInstructions = false;
        autoPausedFallback = false;

        gameModal.classList.add("hidden");
        gameModal.classList.remove(
            "is-open"
        );

        document.body.classList.remove(
            "modal-open"
        );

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
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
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

        gameScore.textContent =
            `分數 ${score}`;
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

        if (result && result.isNewBest && score > 0) {
            playAudioEffect("playNewBest");
            triggerNewBestCelebration();
        }

        renderGameLibrary();

        return result;
    }

    function showAutoPauseStatus() {
        if (instructionHintDismissTimer !== null) {
            window.clearTimeout(instructionHintDismissTimer);
            instructionHintDismissTimer = null;
        }

        gameStatusSource = "autoPause";

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        if (gameStatus && gameStatusMessage) {
            gameStatusMessage.textContent =
                "已自動暫停，隨時可繼續遊玩。";
            gameStatus.hidden = false;
        }
    }

    function clearAutoPauseStatus() {
        if (gameStatusSource === "autoPause") {
            dismissInstructionHint();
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
            hasShownInstructionHint = true;
            hasReportedValidActionForHint = false;
            gameStatusSource = "instructionHint";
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
            gameStatusSource === "autoPause" &&
            currentGameInstance &&
            !isCurrentGamePaused()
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
        gameStatusSource = null;

        if (gameStatus) {
            gameStatusMessage.textContent = "";
            gameStatus.hidden = true;
        }

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }
    }

    function dismissInstructionHint() {
        if (instructionHintDismissTimer !== null) {
            window.clearTimeout(instructionHintDismissTimer);
            instructionHintDismissTimer = null;
        }

        gameStatusSource = null;

        if (gameStatus) {
            gameStatus.hidden = true;
        }

        if (instructionsButton) {
            instructionsButton.classList.remove(
                "needs-attention"
            );
        }

        if (document.activeElement === dismissGameStatusButton) {
            dismissGameStatusButton.blur();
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

            if (typeof currentGameInstance.isPaused === "function") {
                autoPausedFallback = Boolean(currentGameInstance.isPaused());
            } else {
                autoPausedFallback = !autoPausedFallback;
            }

            if (!isCurrentGamePaused()) {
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

        /* 關閉遊戲 */

        closeGameButton.addEventListener(
            "click",
            closeGame
        );

        /* 點擊遊戲視窗外的背景 */

        gameModal.addEventListener(
            "click",
            event => {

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
                dismissInstructionHint();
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

        /* 說明視窗開啟時攔截遊戲鍵盤輸入 */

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
                if (!isInstructionsOpen()) {
                    return;
                }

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
                !isCurrentGamePaused()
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

                if (isGameOpen && !getFullscreenElement()) {
                    event.preventDefault();
                    closeGame();
                }

                return;
            }

            if (!isGameOpen) {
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
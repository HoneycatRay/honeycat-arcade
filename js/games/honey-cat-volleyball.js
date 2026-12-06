/**
 * Honeycat Arcade
 * Honey Cat Volleyball Game
 *
 * 蜂蜜貓打排球：
 * 仿照經典「皮卡丘打排球」玩法，由可愛的三花貓在沙灘球場展開對決。
 * 支援單人對電腦（三種難度）與本機雙人對戰，並完整支援觸控操作與深淺色主題。
 */

window.MiniArcadeGames = window.MiniArcadeGames || {};

window.MiniArcadeGames.honeyCatVolleyball = {

    id: "honey-cat-volleyball",

    name: "蜂蜜貓打排球",

    icon: "🐱",

    description: "操控三花貓跳躍、撲球與殺球，來一場經典沙灘排球對決。",

    category: "Sports",

    tags: ["單人 / 雙人", "觸控友善"],

    instructions: `
        <p><strong>遊戲目標</strong></p>

        <p>
            讓蜂蜜排球落在對手的沙灘場地即可得分。
            可選擇單人對戰電腦（輕鬆 / 標準 / 挑戰）或本機雙人同樂，
            先達到目標分數（5 / 10 / 15 分）的一方獲勝。
        </p>

        <p><strong>單人模式操作（左側蜂蜜三花貓）</strong></p>

        <ul>
            <li>← / → 或 A / D：左右移動</li>
            <li>↑ 或 W：跳躍</li>
            <li>空白鍵 / Enter / Z / F：地面按為「撲球救球」，空中按為「殺球」</li>
            <li>空中殺球時搭配方向鍵（前、上、下）可控制扣球角度與落點</li>
            <li>P：暫停 / 繼續</li>
        </ul>

        <p><strong>雙人模式操作（本機同鍵盤）</strong></p>

        <ul>
            <li>1P（左側蜂蜜三花）：W A S D 移動跳躍，F 或空白鍵撲球 / 殺球</li>
            <li>2P（右側焦糖三花）：↑ ← ↓ → 移動跳躍，Enter 或 / 撲球 / 殺球</li>
        </ul>

        <p><strong>行動裝置操作</strong></p>

        <p>
            單人模式可使用分組觸控按鍵（直向位於球場下方，橫向分布於球場左右兩側）：
            左側控制左右移動，右側控制跳躍與「撲 / 殺」，支援同時按住方向與跳躍／殺球。
            雙人同樂建議使用電腦鍵盤遊玩。
        </p>
    `,

    launch(container, api) {
        const MODE_SETTING = "miniArcade_honeyCatVolleyball_mode";
        const DIFFICULTY_SETTING =
            "miniArcade_honeyCatVolleyball_difficulty";
        const TARGET_SCORE_SETTING =
            "miniArcade_honeyCatVolleyball_targetScore";

        const worldWidth = 820;
        const worldHeight = 500;
        const groundY = 428;
        const netX = worldWidth / 2;
        const netHalfWidth = 7;
        const netTopY = 266;
        const wallPadding = 10;

        const catRadius = 31;
        const catGravity = 1650;
        const moveSpeed = 325;
        const jumpVelocity = -675;
        const diveDuration = 0.36;
        const diveActiveTime = 0.24;
        const diveSpeed = 570;

        const ballRadius = 24;
        const ballGravity = 760;
        const maxBallSpeed = 880;
        const servePauseDuration = 0.55;
        const scorePauseDuration = 1.25;

        const difficultyPresets = {
            easy: {
                label: "輕鬆",
                speedScale: 0.72,
                reactionInterval: 0.18,
                errorRange: 52,
                spikeChance: 0.2,
                diveChance: 0.2
            },
            normal: {
                label: "標準",
                speedScale: 0.9,
                reactionInterval: 0.1,
                errorRange: 24,
                spikeChance: 0.58,
                diveChance: 0.52
            },
            hard: {
                label: "挑戰",
                speedScale: 1.04,
                reactionInterval: 0.05,
                errorRange: 8,
                spikeChance: 0.86,
                diveChance: 0.82
            }
        };

        const targetScoreOptions = [5, 10, 15];

        const savedMode = window.MiniArcadeStorage.getSetting(MODE_SETTING);
        let gameMode = savedMode === "pvp" ? "pvp" : "cpu";

        const savedDifficulty =
            window.MiniArcadeStorage.getSetting(DIFFICULTY_SETTING);
        let difficulty = Object.prototype.hasOwnProperty.call(
            difficultyPresets,
            savedDifficulty
        )
            ? savedDifficulty
            : "normal";

        const savedTarget = Number(
            window.MiniArcadeStorage.getSetting(TARGET_SCORE_SETTING)
        );
        let targetScore = targetScoreOptions.includes(savedTarget)
            ? savedTarget
            : 10;

        /* =========================================
           DOM 建構
           ========================================= */

        const wrapper = document.createElement("section");
        const toolbar = document.createElement("div");
        const scoreboard = document.createElement("span");
        const canvas = document.createElement("canvas");
        const statusElement = document.createElement("p");
        const controls = document.createElement("div");
        const moveGroup = document.createElement("div");
        const actionGroup = document.createElement("div");
        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error(
                "Honeycat Arcade：瀏覽器無法建立蜂蜜貓打排球畫布。"
            );
        }

        wrapper.className = "honey-cat-volleyball-game";
        toolbar.className = "honey-cat-volleyball-toolbar";

        function createSelectField(id, labelText, ariaLabel, options, initialValue) {
            const field = document.createElement("div");
            const label = document.createElement("label");
            const select = document.createElement("select");

            field.className = "honey-cat-volleyball-field";
            label.className = "honey-cat-volleyball-label";
            label.htmlFor = id;
            label.textContent = labelText;

            select.className = "honey-cat-volleyball-select";
            select.id = id;
            select.setAttribute("aria-label", ariaLabel);

            options.forEach(({ value, text }) => {
                const option = document.createElement("option");
                option.value = String(value);
                option.textContent = text;
                select.appendChild(option);
            });

            select.value = String(initialValue);
            field.appendChild(label);
            field.appendChild(select);

            return { field, select };
        }

        const modeField = createSelectField(
            "honeyCatVolleyballMode",
            "模式",
            "對戰模式",
            [
                { value: "cpu", text: "單人 vs 電腦" },
                { value: "pvp", text: "雙人對戰" }
            ],
            gameMode
        );

        const difficultyField = createSelectField(
            "honeyCatVolleyballDifficulty",
            "難度",
            "電腦難度",
            Object.entries(difficultyPresets).map(([value, preset]) => ({
                value,
                text: preset.label
            })),
            difficulty
        );

        const targetField = createSelectField(
            "honeyCatVolleyballTarget",
            "賽制",
            "目標分數",
            targetScoreOptions.map(points => ({
                value: points,
                text: `${points} 分制`
            })),
            targetScore
        );

        scoreboard.className = "honey-cat-volleyball-scoreboard";
        scoreboard.setAttribute("aria-live", "polite");

        toolbar.appendChild(modeField.field);
        toolbar.appendChild(difficultyField.field);
        toolbar.appendChild(targetField.field);
        toolbar.appendChild(scoreboard);

        canvas.className = "honey-cat-volleyball-canvas";
        canvas.width = worldWidth;
        canvas.height = worldHeight;
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "img");
        canvas.setAttribute(
            "aria-label",
            "蜂蜜貓打排球沙灘排球場"
        );

        statusElement.className = "honey-cat-volleyball-status";
        statusElement.setAttribute("aria-live", "polite");

        controls.className = "honey-cat-volleyball-controls";
        controls.setAttribute("aria-label", "排球觸控操作");
        moveGroup.className =
            "honey-cat-volleyball-control-group honey-cat-volleyball-move-group";
        moveGroup.setAttribute("role", "group");
        moveGroup.setAttribute("aria-label", "左右移動");
        actionGroup.className =
            "honey-cat-volleyball-control-group honey-cat-volleyball-action-group";
        actionGroup.setAttribute("role", "group");
        actionGroup.setAttribute("aria-label", "跳躍與撲球殺球");
        controls.appendChild(moveGroup);
        controls.appendChild(actionGroup);

        wrapper.appendChild(toolbar);
        wrapper.appendChild(canvas);
        wrapper.appendChild(statusElement);
        wrapper.appendChild(controls);
        container.appendChild(wrapper);

        /* =========================================
           遊戲狀態
           ========================================= */

        const pressedKeys = new Set();
        const heldPointers = new Map();
        const buttonBindings = [];
        const particles = [];
        const ballTrail = [];

        let leftScore = 0;
        let rightScore = 0;
        let serverSide = "left";
        let rallyState = "serving"; // "serving" | "playing" | "pointScored"
        let rallyTimer = servePauseDuration;
        let lastPointWinner = null;
        let hitStopTimer = 0;
        let shakeTimer = 0;
        let sceneTime = 0;

        let paused = false;
        let matchOver = false;
        let destroyed = false;
        let animationFrameId = null;
        let previousFrameTime = null;

        let aiDecisionTimer = 0;
        let aiTargetX = 615;
        let aiErrorOffset = 0;
        let aiActionCooldown = 0;

        let leftCat = createCat("left");
        let rightCat = createCat("right");
        let ball = createBall("left");

        function createCat(side) {
            const isLeft = side === "left";
            return {
                side,
                x: isLeft ? 185 : worldWidth - 185,
                y: groundY - catRadius,
                velocityX: 0,
                velocityY: 0,
                facing: isLeft ? 1 : -1,
                grounded: true,
                diveTimer: 0,
                diveDirection: isLeft ? 1 : -1,
                spikeWindow: 0,
                spikePoseTimer: 0,
                hitCooldown: 0,
                runPhase: 0,
                squash: 0,
                mood: "normal" // "normal" | "happy" | "dizzy"
            };
        }

        function createBall(serveFrom) {
            return {
                x: serveFrom === "left" ? 185 : worldWidth - 185,
                y: 112,
                velocityX: 0,
                velocityY: 0,
                angle: 0,
                spin: 0,
                spiked: false,
                lastTouchedBy: null
            };
        }

        function isDarkTheme() {
            return document.documentElement.dataset.theme === "dark";
        }

        function clamp(value, min, max) {
            return Math.max(min, Math.min(max, value));
        }

        /* =========================================
           觸控按鈕
           ========================================= */

        function createTouchButton(
            group,
            label,
            action,
            ariaLabel,
            isPrimary = false
        ) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = isPrimary
                ? "honey-cat-volleyball-control honey-cat-volleyball-control-action"
                : "honey-cat-volleyball-control";
            button.textContent = label;
            button.setAttribute("aria-label", ariaLabel);

            const pointerDown = event => {
                if (event.button !== undefined && event.button !== 0) {
                    return;
                }

                event.preventDefault();
                if (event.pointerType === "touch") {
                    wrapper.classList.add("is-touch");
                }
                try {
                    button.setPointerCapture(event.pointerId);
                } catch {
                    // Synthetic events without an active pointer may not support capture.
                }
                heldPointers.set(event.pointerId, action);
                button.classList.add("is-pressed");

                if (!paused && !matchOver) {
                    if (action === "jump") {
                        tryJump(leftCat);
                    } else if (action === "action") {
                        const moveDir = getLeftHorizontalInput();
                        tryAction(leftCat, moveDir);
                    }
                    api.reportValidAction?.();
                    startAnimation();
                }
            };

            const pointerUp = event => {
                heldPointers.delete(event.pointerId);
                button.classList.remove("is-pressed");
            };

            button.addEventListener("pointerdown", pointerDown);
            button.addEventListener("pointerup", pointerUp);
            button.addEventListener("pointercancel", pointerUp);
            button.addEventListener("lostpointercapture", pointerUp);

            group.appendChild(button);
            buttonBindings.push({ button, pointerDown, pointerUp });
        }

        createTouchButton(moveGroup, "←", "left", "向左移動");
        createTouchButton(moveGroup, "→", "right", "向右移動");
        createTouchButton(actionGroup, "跳躍", "jump", "跳躍");
        createTouchButton(
            actionGroup,
            "撲 / 殺",
            "action",
            "撲球或空中殺球",
            true
        );

        /* =========================================
           粒子與視覺特效
           ========================================= */

        function spawnParticles(x, y, count, options) {
            for (let index = 0; index < count; index++) {
                const angle =
                    options.minAngle +
                    Math.random() * (options.maxAngle - options.minAngle);
                const speed =
                    options.minSpeed +
                    Math.random() * (options.maxSpeed - options.minSpeed);

                particles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    size:
                        options.minSize +
                        Math.random() * (options.maxSize - options.minSize),
                    color:
                        options.colors[
                            Math.floor(Math.random() * options.colors.length)
                        ],
                    life: options.life,
                    maxLife: options.life,
                    gravity: options.gravity ?? 260,
                    ring: Boolean(options.ring)
                });
            }
        }

        function spawnImpactRing(x, y, color, size) {
            particles.push({
                x,
                y,
                vx: 0,
                vy: 0,
                size,
                color,
                life: 0.28,
                maxLife: 0.28,
                gravity: 0,
                ring: true
            });
        }

        function updateParticles(deltaSeconds) {
            for (let index = particles.length - 1; index >= 0; index--) {
                const particle = particles[index];
                particle.life -= deltaSeconds;

                if (particle.life <= 0) {
                    particles.splice(index, 1);
                    continue;
                }

                if (!particle.ring) {
                    particle.vy += particle.gravity * deltaSeconds;
                    particle.x += particle.vx * deltaSeconds;
                    particle.y += particle.vy * deltaSeconds;
                }
            }
        }

        /* =========================================
           HUD 與回合流程
           ========================================= */

        function getRightPlayerLabel() {
            return gameMode === "cpu" ? "電腦" : "2P";
        }

        function updateHud() {
            const rightLabel = getRightPlayerLabel();
            scoreboard.textContent =
                `蜂蜜貓 ${leftScore} : ${rightScore} ${rightLabel}`;
            difficultyField.field.hidden = gameMode !== "cpu";
        }

        function getDefaultStatusText() {
            if (gameMode === "pvp") {
                return "1P：WASD + F/空白鍵　|　2P：方向鍵 + Enter";
            }

            if (wrapper.classList.contains("is-touch")) {
                return "用下方按鍵移動、跳躍，空中按「撲 / 殺」扣殺！";
            }

            return "方向鍵或 WASD 移動跳躍，空白鍵／Enter 撲球與殺球！";
        }

        function resetRally(serveFrom) {
            serverSide = serveFrom;
            leftCat = createCat("left");
            rightCat = createCat("right");
            ball = createBall(serveFrom);
            ballTrail.length = 0;
            rallyState = "serving";
            rallyTimer = servePauseDuration;
            lastPointWinner = null;
            aiDecisionTimer = 0.08;
            aiTargetX = worldWidth - 185;
            aiErrorOffset = 0;
            aiActionCooldown = 0;

            const serverName =
                serveFrom === "left"
                    ? "蜂蜜貓"
                    : gameMode === "cpu"
                        ? "電腦三花"
                        : "2P 焦糖貓";
            statusElement.textContent = `${serverName}發球準備！`;
        }

        function resetMatch() {
            leftScore = 0;
            rightScore = 0;
            matchOver = false;
            paused = false;
            hitStopTimer = 0;
            shakeTimer = 0;
            particles.length = 0;
            api.markGameInProgress?.();
            api.updateScore(0);
            resetRally("left");
            updateHud();
            draw();
            startAnimation();
        }

        function awardPoint(winner) {
            if (rallyState !== "playing" || matchOver) {
                return;
            }

            rallyState = "pointScored";
            rallyTimer = scorePauseDuration;
            lastPointWinner = winner;

            if (winner === "left") {
                leftScore++;
                leftCat.mood = "happy";
                rightCat.mood = "dizzy";
            } else {
                rightScore++;
                rightCat.mood = "happy";
                leftCat.mood = "dizzy";
            }

            ball.y = groundY - ballRadius;
            ball.velocityY = -Math.max(210, Math.abs(ball.velocityY) * 0.45);
            ball.velocityX *= 0.42;
            ball.spiked = false;
            shakeTimer = 0.16;

            spawnImpactRing(ball.x, groundY - 4, "#f4a93b", 44);
            spawnParticles(ball.x, groundY - 4, 12, {
                minAngle: -Math.PI + 0.25,
                maxAngle: -0.25,
                minSpeed: 80,
                maxSpeed: 220,
                minSize: 3,
                maxSize: 6,
                colors: ["#f6d595", "#f2a541", "#fff4dc"],
                life: 0.48,
                gravity: 480
            });

            updateHud();
            api.updateScore(leftScore);

            if (leftScore >= targetScore || rightScore >= targetScore) {
                matchOver = true;
                rallyTimer = 0;
                const winnerText =
                    winner === "left"
                        ? "蜂蜜貓贏得比賽！"
                        : gameMode === "cpu"
                            ? "電腦三花獲勝！"
                            : "2P 焦糖貓贏得比賽！";

                statusElement.textContent =
                    `${winnerText}（${leftScore} : ${rightScore}）按「重新開始」或 R 鍵再戰。`;

                spawnParticles(
                    winner === "left" ? leftCat.x : rightCat.x,
                    (winner === "left" ? leftCat.y : rightCat.y) - 35,
                    22,
                    {
                        minAngle: -Math.PI,
                        maxAngle: 0,
                        minSpeed: 120,
                        maxSpeed: 310,
                        minSize: 4,
                        maxSize: 7,
                        colors: ["#f5b642", "#f27d42", "#59b5f2", "#ffffff"],
                        life: 0.9,
                        gravity: 420
                    }
                );

                api.recordScore(leftScore);
                return;
            }

            const scorerName =
                winner === "left"
                    ? "蜂蜜貓"
                    : gameMode === "cpu"
                        ? "電腦三花"
                        : "2P 焦糖貓";
            statusElement.textContent =
                `${scorerName}得分！（${leftScore} : ${rightScore}）`;
        }

        /* =========================================
           輸入讀取與角色動作
           ========================================= */

        function isKeyDown(...keys) {
            return keys.some(key => pressedKeys.has(key));
        }

        function getHeldTouchActions() {
            const actions = new Set();
            heldPointers.forEach(action => actions.add(action));
            return actions;
        }

        function getLeftHorizontalInput() {
            const touch = getHeldTouchActions();
            const moveLeft =
                isKeyDown("a") ||
                (gameMode === "cpu" && isKeyDown("arrowleft")) ||
                touch.has("left");
            const moveRight =
                isKeyDown("d") ||
                (gameMode === "cpu" && isKeyDown("arrowright")) ||
                touch.has("right");

            if (moveLeft === moveRight) {
                return 0;
            }

            return moveLeft ? -1 : 1;
        }

        function getLeftVerticalAim() {
            const up =
                isKeyDown("w") ||
                (gameMode === "cpu" && isKeyDown("arrowup"));
            const down =
                isKeyDown("s") ||
                (gameMode === "cpu" && isKeyDown("arrowdown"));

            if (up === down) {
                return 0;
            }

            return up ? -1 : 1;
        }

        function getRightHorizontalInput() {
            const moveLeft = isKeyDown("arrowleft");
            const moveRight = isKeyDown("arrowright");

            if (moveLeft === moveRight) {
                return 0;
            }

            return moveLeft ? -1 : 1;
        }

        function getRightVerticalAim() {
            const up = isKeyDown("arrowup");
            const down = isKeyDown("arrowdown");

            if (up === down) {
                return 0;
            }

            return up ? -1 : 1;
        }

        function tryJump(cat) {
            if (!cat.grounded || cat.diveTimer > 0) {
                return false;
            }

            cat.velocityY = jumpVelocity;
            cat.grounded = false;
            cat.squash = -0.18;

            spawnParticles(cat.x, groundY - 3, 5, {
                minAngle: -Math.PI + 0.3,
                maxAngle: -0.3,
                minSpeed: 35,
                maxSpeed: 95,
                minSize: 3,
                maxSize: 5,
                colors: ["#efe0bd", "#ffffff"],
                life: 0.28,
                gravity: 200
            });

            return true;
        }

        function tryAction(cat, horizontalInput) {
            if (cat.diveTimer > 0) {
                return false;
            }

            if (cat.grounded) {
                const defaultDir = cat.side === "left" ? 1 : -1;
                const diveDir = horizontalInput !== 0 ? horizontalInput : defaultDir;

                cat.diveTimer = diveDuration;
                cat.diveDirection = diveDir;
                cat.facing = diveDir;
                cat.velocityX = diveDir * diveSpeed;
                cat.squash = 0.22;

                spawnParticles(cat.x - diveDir * 18, groundY - 4, 8, {
                    minAngle: diveDir > 0 ? -Math.PI : -0.7,
                    maxAngle: diveDir > 0 ? -Math.PI + 0.7 : 0,
                    minSpeed: 70,
                    maxSpeed: 170,
                    minSize: 3,
                    maxSize: 6,
                    colors: ["#f1d9aa", "#fff5de"],
                    life: 0.34,
                    gravity: 260
                });

                return true;
            }

            // 空中按動作鍵：觸發殺球判定窗口
            if (cat.spikePoseTimer <= 0.04) {
                cat.spikeWindow = 0.17;
                cat.spikePoseTimer = 0.22;
                return true;
            }

            return false;
        }

        /* =========================================
           電腦 AI（軌跡預測 + 撲球 + 殺球）
           ========================================= */

        function predictBallLandingX() {
            let simX = ball.x;
            let simY = ball.y;
            let simVx = ball.velocityX;
            let simVy = ball.velocityY;
            const step = 0.025;

            for (let stepIndex = 0; stepIndex < 105; stepIndex++) {
                simVy += ballGravity * step;
                simX += simVx * step;
                simY += simVy * step;

                if (simX < ballRadius) {
                    simX = ballRadius;
                    simVx = Math.abs(simVx) * 0.94;
                } else if (simX > worldWidth - ballRadius) {
                    simX = worldWidth - ballRadius;
                    simVx = -Math.abs(simVx) * 0.94;
                }

                if (simY < ballRadius) {
                    simY = ballRadius;
                    simVy = Math.abs(simVy) * 0.88;
                }

                if (simY >= groundY - 56) {
                    return simX;
                }
            }

            return simX;
        }

        function computeAiControl(deltaSeconds) {
            const preset = difficultyPresets[difficulty];
            aiDecisionTimer -= deltaSeconds;
            aiActionCooldown = Math.max(0, aiActionCooldown - deltaSeconds);

            if (aiDecisionTimer <= 0) {
                aiDecisionTimer = preset.reactionInterval;
                aiErrorOffset =
                    (Math.random() * 2 - 1) * preset.errorRange;

                const predictedX = predictBallLandingX();
                const ballComingToRight =
                    ball.x >= netX - 18 ||
                    (ball.velocityX > 35 && predictedX >= netX - 12);

                if (rallyState === "serving" && serverSide === "right") {
                    aiTargetX = ball.x + 12;
                } else if (ballComingToRight) {
                    // 稍微站在球偏右側，讓回球自然朝左側過網
                    const strikeOffset =
                        predictedX < netX + 95 ? 24 : 15;
                    aiTargetX = clamp(
                        predictedX + strikeOffset + aiErrorOffset,
                        netX + netHalfWidth + catRadius + 6,
                        worldWidth - catRadius - wallPadding
                    );
                } else {
                    aiTargetX = 612 + aiErrorOffset * 0.45;
                }
            }

            const deltaX = aiTargetX - rightCat.x;
            let moveDir = 0;

            if (Math.abs(deltaX) > 10) {
                moveDir = deltaX > 0 ? 1 : -1;
            }

            let aimVertical = 0;

            if (rallyState === "playing") {
                const distanceToBall = Math.hypot(
                    ball.x - rightCat.x,
                    ball.y - rightCat.y
                );

                // 發球或高球近網：起跳準備殺球或攔網
                const inSpikeZone =
                    ball.x > netX + 16 &&
                    ball.x < worldWidth - 55 &&
                    ball.y < groundY - 98 &&
                    ball.y > 105 &&
                    ball.velocityY > -150 &&
                    Math.abs(ball.x - (rightCat.x - 16)) < 72;

                if (
                    rightCat.grounded &&
                    inSpikeZone &&
                    aiActionCooldown <= 0
                ) {
                    if (Math.random() < preset.spikeChance + 0.25) {
                        tryJump(rightCat);
                        aiActionCooldown = 0.28;
                    }
                }

                // 空中接近球時扣殺
                if (
                    !rightCat.grounded &&
                    rightCat.spikeWindow <= 0 &&
                    distanceToBall < catRadius + ballRadius + 34 &&
                    ball.x > netX + 10 &&
                    aiActionCooldown <= 0
                ) {
                    if (Math.random() < preset.spikeChance) {
                        aimVertical = ball.x < netX + 160 ? 1 : -1;
                        tryAction(rightCat, -1);
                        aiActionCooldown = 0.25;
                    }
                }

                // 低球快落地且來不及走到時撲球救球
                const needsDive =
                    rightCat.grounded &&
                    rightCat.diveTimer <= 0 &&
                    ball.x > netX + 15 &&
                    ball.y > groundY - 128 &&
                    ball.velocityY > 135 &&
                    Math.abs(ball.x - rightCat.x) > 58 &&
                    Math.abs(ball.x - rightCat.x) < 165 &&
                    aiActionCooldown <= 0;

                if (needsDive && Math.random() < preset.diveChance) {
                    const diveDir = ball.x < rightCat.x ? -1 : 1;
                    tryAction(rightCat, diveDir);
                    aiActionCooldown = 0.45;
                }
            }

            return {
                moveDir,
                aimVertical,
                speedMultiplier: preset.speedScale
            };
        }

        /* =========================================
           物理更新
           ========================================= */

        function getCourtBounds(side) {
            if (side === "left") {
                return {
                    minX: wallPadding + catRadius,
                    maxX: netX - netHalfWidth - catRadius - 2
                };
            }

            return {
                minX: netX + netHalfWidth + catRadius + 2,
                maxX: worldWidth - wallPadding - catRadius
            };
        }

        function updateCat(cat, deltaSeconds, moveDir, speedMultiplier = 1) {
            cat.hitCooldown = Math.max(0, cat.hitCooldown - deltaSeconds);
            cat.spikeWindow = Math.max(0, cat.spikeWindow - deltaSeconds);
            cat.spikePoseTimer = Math.max(0, cat.spikePoseTimer - deltaSeconds);
            cat.squash *= Math.pow(0.001, deltaSeconds);

            if (cat.diveTimer > 0) {
                cat.diveTimer = Math.max(0, cat.diveTimer - deltaSeconds);
                const elapsed = diveDuration - cat.diveTimer;

                if (elapsed < diveActiveTime) {
                    const slideRatio = 1 - (elapsed / diveActiveTime) * 0.52;
                    cat.velocityX =
                        cat.diveDirection * diveSpeed * slideRatio;
                } else {
                    cat.velocityX *= Math.pow(0.002, deltaSeconds);
                }
            } else {
                const targetVx = moveDir * moveSpeed * speedMultiplier;
                const blend = cat.grounded ? 18 : 11;
                cat.velocityX +=
                    (targetVx - cat.velocityX) *
                    Math.min(1, blend * deltaSeconds);

                if (moveDir !== 0) {
                    cat.facing = moveDir;
                }
            }

            const wasGrounded = cat.grounded;
            cat.velocityY += catGravity * deltaSeconds;
            cat.x += cat.velocityX * deltaSeconds;
            cat.y += cat.velocityY * deltaSeconds;

            const bounds = getCourtBounds(cat.side);
            if (cat.x < bounds.minX) {
                cat.x = bounds.minX;
                if (cat.velocityX < 0) {
                    cat.velocityX = 0;
                }
            } else if (cat.x > bounds.maxX) {
                cat.x = bounds.maxX;
                if (cat.velocityX > 0) {
                    cat.velocityX = 0;
                }
            }

            const floorY = groundY - catRadius;
            if (cat.y >= floorY) {
                cat.y = floorY;
                if (!wasGrounded && cat.velocityY > 180) {
                    cat.squash = 0.2;
                }
                cat.velocityY = 0;
                cat.grounded = true;
                cat.spikeWindow = 0;
            }

            if (cat.grounded && Math.abs(cat.velocityX) > 25 && cat.diveTimer <= 0) {
                cat.runPhase += deltaSeconds * 14;
            }
        }

        function resolveNetCollision() {
            const closestY = clamp(ball.y, netTopY, groundY);
            const dx = ball.x - netX;
            const dy = ball.y - closestY;
            const minDistance = ballRadius + netHalfWidth;
            const distSq = dx * dx + dy * dy;

            if (distSq >= minDistance * minDistance) {
                return;
            }

            let dist = Math.sqrt(distSq);
            let nx;
            let ny;

            if (dist < 0.001) {
                nx = ball.velocityX >= 0 ? -1 : 1;
                ny = -0.3;
                const norm = Math.hypot(nx, ny);
                nx /= norm;
                ny /= norm;
                dist = 0.001;
            } else {
                nx = dx / dist;
                ny = dy / dist;
            }

            const overlap = minDistance - dist;
            ball.x += nx * overlap;
            ball.y += ny * overlap;

            const velocityDot = ball.velocityX * nx + ball.velocityY * ny;
            if (velocityDot < 0) {
                const restitution = closestY === netTopY ? 0.84 : 0.78;
                ball.velocityX -= (1 + restitution) * velocityDot * nx;
                ball.velocityY -= (1 + restitution) * velocityDot * ny;

                // 避免球剛好垂直停在網頂正中央
                if (closestY === netTopY && Math.abs(ball.velocityX) < 55) {
                    ball.velocityX += (dx >= 0 ? 1 : -1) * 75;
                }

                ball.spiked = false;
                ball.spin = clamp(ball.velocityX * 0.025, -14, 14);
            }
        }

        function executeSpike(cat, horizontalInput, verticalAim) {
            const forwardDir = cat.side === "left" ? 1 : -1;
            let vx;
            let vy;

            if (horizontalInput === forwardDir && verticalAim > 0) {
                // 前 + 下：超急墜直線扣殺
                vx = forwardDir * 680;
                vy = 325;
            } else if (horizontalInput === forwardDir && verticalAim < 0) {
                // 前 + 上：高速長距離平飛扣殺
                vx = forwardDir * 725;
                vy = -190;
            } else if (horizontalInput === forwardDir) {
                // 前：經典斜下強力殺球
                vx = forwardDir * 745;
                vy = 140;
            } else if (verticalAim > 0) {
                // 下：近網急墜吊球
                vx = forwardDir * 335;
                vy = 295;
            } else if (verticalAim < 0) {
                // 上：高速深遠吊高球
                vx = forwardDir * 445;
                vy = -345;
            } else if (horizontalInput === -forwardDir) {
                // 後：穩健長抽解圍
                vx = forwardDir * 520;
                vy = -240;
            } else {
                // 無方向：均衡平快扣殺
                vx = forwardDir * 665;
                vy = 55;
            }

            ball.velocityX = vx;
            ball.velocityY = vy;
            ball.spiked = true;
            ball.spin = forwardDir * 26;
            ball.lastTouchedBy = cat.side;

            cat.spikeWindow = 0;
            cat.spikePoseTimer = 0.26;
            cat.hitCooldown = 0.16;
            cat.squash = -0.22;

            hitStopTimer = 0.055;
            shakeTimer = 0.14;

            spawnImpactRing(ball.x, ball.y, "#f5ae35", 50);
            spawnParticles(ball.x, ball.y, 14, {
                minAngle: 0,
                maxAngle: Math.PI * 2,
                minSpeed: 120,
                maxSpeed: 340,
                minSize: 3,
                maxSize: 6.5,
                colors: ["#ffd166", "#f4972a", "#fff7e0"],
                life: 0.36,
                gravity: 160
            });
        }

        function resolveCatBallCollision(cat, horizontalInput, verticalAim) {
            if (cat.hitCooldown > 0) {
                return;
            }

            const isDiving = cat.diveTimer > diveDuration - diveActiveTime;
            const centerX = isDiving
                ? cat.x + cat.diveDirection * 10
                : cat.x;
            const centerY = isDiving ? cat.y + 8 : cat.y - 3;

            const dx = ball.x - centerX;
            const dy = ball.y - centerY;
            const dist = Math.hypot(dx, dy);

            // 空中殺球判定（比一般碰撞稍微寬鬆，手感像皮卡丘打排球一樣爽快）
            if (
                !cat.grounded &&
                cat.spikeWindow > 0 &&
                dist <= catRadius + ballRadius + 24
            ) {
                executeSpike(cat, horizontalInput, verticalAim);
                return;
            }

            const effectiveCatRadius = isDiving ? catRadius + 8 : catRadius;
            const minDistance = effectiveCatRadius + ballRadius;

            if (dist >= minDistance) {
                return;
            }

            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : -1;
            const overlap = minDistance - dist + 1;

            ball.x += nx * overlap;
            ball.y += ny * overlap;

            const forwardDir = cat.side === "left" ? 1 : -1;

            if (isDiving) {
                // 撲球救球：穩穩托高往網的方向飛
                ball.velocityX = clamp(
                    forwardDir * 245 + dx * 2.2,
                    -390,
                    390
                );
                ball.velocityY = -555;
            } else {
                const horizontalKick =
                    nx * 335 + cat.velocityX * 0.45;
                ball.velocityX = clamp(horizontalKick, -440, 440);

                if (ny <= 0.35) {
                    // 正常頭頂／掌托擊球：保證清脆的拋物線高度
                    const upwardSpeed = Math.max(
                        515,
                        Math.min(625, Math.abs(ball.velocityY) * 0.78 + 250)
                    );
                    ball.velocityY = -upwardSpeed;
                } else {
                    ball.velocityY = Math.max(180, Math.abs(ball.velocityY) * 0.6);
                }
            }

            ball.spiked = false;
            ball.spin = clamp(ball.velocityX * 0.032, -16, 16);
            ball.lastTouchedBy = cat.side;
            cat.hitCooldown = 0.095;
            cat.squash = 0.16;

            spawnParticles(
                centerX + nx * effectiveCatRadius,
                centerY + ny * effectiveCatRadius,
                6,
                {
                    minAngle: 0,
                    maxAngle: Math.PI * 2,
                    minSpeed: 55,
                    maxSpeed: 155,
                    minSize: 2.5,
                    maxSize: 5,
                    colors: ["#fff8e8", "#f7cc78"],
                    life: 0.25,
                    gravity: 140
                }
            );
        }

        function updateBallSubstep(stepDt, leftMove, leftAim, rightMove, rightAim) {
            ball.velocityY += ballGravity * stepDt;

            const speed = Math.hypot(ball.velocityX, ball.velocityY);
            if (speed > maxBallSpeed) {
                const scale = maxBallSpeed / speed;
                ball.velocityX *= scale;
                ball.velocityY *= scale;
            }

            ball.x += ball.velocityX * stepDt;
            ball.y += ball.velocityY * stepDt;
            ball.angle += ball.spin * stepDt;

            // 左右牆面反彈
            if (ball.x < ballRadius) {
                ball.x = ballRadius;
                ball.velocityX = Math.abs(ball.velocityX) * 0.94;
                ball.spin = clamp(ball.velocityY * 0.02, -14, 14);
            } else if (ball.x > worldWidth - ballRadius) {
                ball.x = worldWidth - ballRadius;
                ball.velocityX = -Math.abs(ball.velocityX) * 0.94;
                ball.spin = clamp(-ball.velocityY * 0.02, -14, 14);
            }

            // 天花板反彈
            if (ball.y < ballRadius) {
                ball.y = ballRadius;
                ball.velocityY = Math.abs(ball.velocityY) * 0.88;
            }

            resolveNetCollision();

            if (rallyState === "playing") {
                resolveCatBallCollision(leftCat, leftMove, leftAim);
                resolveCatBallCollision(rightCat, rightMove, rightAim);

                if (ball.y + ballRadius >= groundY) {
                    awardPoint(ball.x < netX ? "right" : "left");
                }
            } else if (rallyState === "pointScored") {
                if (ball.y + ballRadius >= groundY) {
                    ball.y = groundY - ballRadius;
                    ball.velocityY = -Math.abs(ball.velocityY) * 0.52;
                    ball.velocityX *= 0.8;
                }
            }
        }

        function update(deltaSeconds) {
            sceneTime += deltaSeconds;
            shakeTimer = Math.max(0, shakeTimer - deltaSeconds);
            updateParticles(deltaSeconds);

            if (matchOver) {
                // 比賽結束後仍讓球自然彈跳停下
                if (ball.y + ballRadius < groundY || Math.abs(ball.velocityY) > 20) {
                    ball.velocityY += ballGravity * deltaSeconds * 0.65;
                    ball.x += ball.velocityX * deltaSeconds * 0.65;
                    ball.y += ball.velocityY * deltaSeconds * 0.65;
                    if (ball.y + ballRadius >= groundY) {
                        ball.y = groundY - ballRadius;
                        ball.velocityY = -Math.abs(ball.velocityY) * 0.45;
                        ball.velocityX *= 0.78;
                    }
                }
                return;
            }

            if (hitStopTimer > 0) {
                hitStopTimer = Math.max(0, hitStopTimer - deltaSeconds);
                return;
            }

            const leftMove = getLeftHorizontalInput();
            const leftAim = getLeftVerticalAim();

            let rightMove = 0;
            let rightAim = 0;
            let rightSpeedMultiplier = 1;

            if (gameMode === "pvp") {
                rightMove = getRightHorizontalInput();
                rightAim = getRightVerticalAim();
            } else {
                const aiControl = computeAiControl(deltaSeconds);
                rightMove = aiControl.moveDir;
                rightAim = aiControl.aimVertical;
                rightSpeedMultiplier = aiControl.speedMultiplier;
            }

            // 持續按住跳躍鍵時落地可順暢續跳
            const touchActions = getHeldTouchActions();
            const leftWantsJump =
                isKeyDown("w") ||
                (gameMode === "cpu" && isKeyDown("arrowup")) ||
                touchActions.has("jump");

            if (leftWantsJump && leftCat.grounded && leftCat.diveTimer <= 0) {
                tryJump(leftCat);
            }

            if (
                gameMode === "pvp" &&
                isKeyDown("arrowup") &&
                rightCat.grounded &&
                rightCat.diveTimer <= 0
            ) {
                tryJump(rightCat);
            }

            updateCat(leftCat, deltaSeconds, leftMove, 1);
            updateCat(rightCat, deltaSeconds, rightMove, rightSpeedMultiplier);

            if (rallyState === "serving") {
                rallyTimer -= deltaSeconds;
                if (rallyTimer <= 0) {
                    rallyState = "playing";
                    statusElement.textContent = getDefaultStatusText();
                }
                return;
            }

            if (rallyState === "pointScored") {
                // 得分瞬間短暫慢動作彈跳（致敬皮卡丘打排球）
                const slowDt = deltaSeconds * 0.45;
                updateBallSubstep(slowDt, leftMove, leftAim, rightMove, rightAim);
                rallyTimer -= deltaSeconds;

                if (rallyTimer <= 0) {
                    resetRally(lastPointWinner || "left");
                }
                return;
            }

            const subSteps = 2;
            const stepDt = deltaSeconds / subSteps;

            for (let index = 0; index < subSteps; index++) {
                updateBallSubstep(stepDt, leftMove, leftAim, rightMove, rightAim);
                if (rallyState !== "playing") {
                    break;
                }
            }

            if (ball.spiked) {
                ballTrail.push({
                    x: ball.x,
                    y: ball.y,
                    alpha: 0.55
                });
                if (ballTrail.length > 8) {
                    ballTrail.shift();
                }
            }

            for (let index = ballTrail.length - 1; index >= 0; index--) {
                ballTrail[index].alpha -= deltaSeconds * 2.4;
                if (ballTrail[index].alpha <= 0) {
                    ballTrail.splice(index, 1);
                }
            }
        }

        /* =========================================
           繪圖工具與背景
           ========================================= */

        function drawRoundedRect(x, y, width, height, radius) {
            const corner = Math.min(radius, width / 2, height / 2);

            context.beginPath();
            context.moveTo(x + corner, y);
            context.lineTo(x + width - corner, y);
            context.quadraticCurveTo(x + width, y, x + width, y + corner);
            context.lineTo(x + width, y + height - corner);
            context.quadraticCurveTo(
                x + width,
                y + height,
                x + width - corner,
                y + height
            );
            context.lineTo(x + corner, y + height);
            context.quadraticCurveTo(x, y + height, x, y + height - corner);
            context.lineTo(x, y + corner);
            context.quadraticCurveTo(x, y, x + corner, y);
            context.closePath();
        }

        function drawCloud(x, y, scale, fillStyle) {
            context.fillStyle = fillStyle;
            context.beginPath();
            context.ellipse(x, y, 28 * scale, 13 * scale, 0, 0, Math.PI * 2);
            context.ellipse(
                x - 19 * scale,
                y + 3 * scale,
                18 * scale,
                10 * scale,
                0,
                0,
                Math.PI * 2
            );
            context.ellipse(
                x + 20 * scale,
                y + 4 * scale,
                19 * scale,
                10 * scale,
                0,
                0,
                Math.PI * 2
            );
            context.fill();
        }

        function drawBackground() {
            const dark = isDarkTheme();
            const horizonY = 342;

            // 天空漸層
            const skyGradient = context.createLinearGradient(0, 0, 0, horizonY);
            if (dark) {
                skyGradient.addColorStop(0, "#19253d");
                skyGradient.addColorStop(0.58, "#334263");
                skyGradient.addColorStop(1, "#7c5e6b");
            } else {
                skyGradient.addColorStop(0, "#b8e3f6");
                skyGradient.addColorStop(0.62, "#def2fb");
                skyGradient.addColorStop(1, "#f7f5ea");
            }
            context.fillStyle = skyGradient;
            context.fillRect(0, 0, worldWidth, horizonY);

            // 太陽 / 黃昏夕陽
            const sunX = 684;
            const sunY = dark ? 114 : 84;
            const sunGlow = context.createRadialGradient(
                sunX,
                sunY,
                10,
                sunX,
                sunY,
                68
            );
            if (dark) {
                sunGlow.addColorStop(0, "rgba(255, 206, 136, 0.92)");
                sunGlow.addColorStop(0.45, "rgba(247, 152, 102, 0.32)");
                sunGlow.addColorStop(1, "rgba(247, 152, 102, 0)");
            } else {
                sunGlow.addColorStop(0, "rgba(255, 249, 219, 0.96)");
                sunGlow.addColorStop(0.45, "rgba(255, 228, 154, 0.35)");
                sunGlow.addColorStop(1, "rgba(255, 228, 154, 0)");
            }
            context.fillStyle = sunGlow;
            context.beginPath();
            context.arc(sunX, sunY, 68, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = dark ? "#ffd9a0" : "#fff7d6";
            context.beginPath();
            context.arc(sunX, sunY, 26, 0, Math.PI * 2);
            context.fill();

            // 飄動白雲
            const drift = (sceneTime * 9) % (worldWidth + 180);
            const cloudColor = dark
                ? "rgba(255, 228, 214, 0.16)"
                : "rgba(255, 255, 255, 0.72)";
            drawCloud(((120 + drift) % (worldWidth + 160)) - 80, 96, 1.05, cloudColor);
            drawCloud(((430 + drift * 0.7) % (worldWidth + 160)) - 80, 68, 0.78, cloudColor);
            drawCloud(((640 + drift * 0.5) % (worldWidth + 160)) - 80, 148, 0.85, cloudColor);

            // 遠方海面
            const seaGradient = context.createLinearGradient(0, horizonY, 0, groundY);
            if (dark) {
                seaGradient.addColorStop(0, "#233d58");
                seaGradient.addColorStop(1, "#355873");
            } else {
                seaGradient.addColorStop(0, "#70bfd6");
                seaGradient.addColorStop(1, "#a4dbe6");
            }
            context.fillStyle = seaGradient;
            context.fillRect(0, horizonY, worldWidth, groundY - horizonY);

            // 海面細微波光
            context.strokeStyle = dark
                ? "rgba(255, 212, 160, 0.18)"
                : "rgba(255, 255, 255, 0.42)";
            context.lineWidth = 2;
            context.lineCap = "round";

            for (let index = 0; index < 7; index++) {
                const waveX = 56 + index * 114 + Math.sin(sceneTime * 1.4 + index) * 8;
                const waveY = horizonY + 18 + (index % 3) * 18;
                context.beginPath();
                context.moveTo(waveX, waveY);
                context.lineTo(waveX + 34, waveY);
                context.stroke();
            }

            // 沙灘岸線白浪
            context.fillStyle = dark
                ? "rgba(220, 232, 240, 0.14)"
                : "rgba(255, 255, 255, 0.55)";
            context.fillRect(0, groundY - 6, worldWidth, 6);

            // 蜂蜜沙灘地面
            const sandGradient = context.createLinearGradient(0, groundY, 0, worldHeight);
            if (dark) {
                sandGradient.addColorStop(0, "#9b8362");
                sandGradient.addColorStop(0.28, "#836d51");
                sandGradient.addColorStop(1, "#66543e");
            } else {
                sandGradient.addColorStop(0, "#f6e0b5");
                sandGradient.addColorStop(0.28, "#ecd09b");
                sandGradient.addColorStop(1, "#dfc085");
            }
            context.fillStyle = sandGradient;
            context.fillRect(0, groundY, worldWidth, worldHeight - groundY);

            // 沙灘頂端邊線與球場標線
            context.fillStyle = dark
                ? "rgba(255, 236, 200, 0.24)"
                : "rgba(255, 255, 255, 0.72)";
            context.fillRect(0, groundY, worldWidth, 3);

            context.fillStyle = dark
                ? "rgba(255, 238, 210, 0.2)"
                : "rgba(255, 255, 255, 0.56)";
            context.fillRect(26, groundY + 12, worldWidth - 52, 3);
            context.fillRect(netX - 2, groundY + 4, 4, 48);

            // 細微沙紋
            context.fillStyle = dark
                ? "rgba(56, 42, 26, 0.22)"
                : "rgba(181, 143, 82, 0.18)";
            for (let x = 44; x < worldWidth - 30; x += 84) {
                drawRoundedRect(x, groundY + 34 + (x % 16), 28, 4, 2);
                context.fill();
            }
        }

        function drawNet() {
            const dark = isDarkTheme();
            const poleLeft = netX - netHalfWidth;
            const poleHeight = groundY - netTopY + 12;

            // 網底陰影
            context.fillStyle = "rgba(0, 0, 0, 0.16)";
            context.beginPath();
            context.ellipse(netX, groundY + 12, 18, 5, 0, 0, Math.PI * 2);
            context.fill();

            // 網柱主體
            const poleGradient = context.createLinearGradient(
                poleLeft,
                0,
                poleLeft + netHalfWidth * 2,
                0
            );
            poleGradient.addColorStop(0, dark ? "#d8dde6" : "#ffffff");
            poleGradient.addColorStop(0.55, dark ? "#aab4c4" : "#e7ebf0");
            poleGradient.addColorStop(1, dark ? "#7c8799" : "#c7d0da");

            context.fillStyle = poleGradient;
            drawRoundedRect(poleLeft, netTopY, netHalfWidth * 2, poleHeight, 5);
            context.fill();

            // 網格細紋（表現排球網側面感）
            context.strokeStyle = dark
                ? "rgba(38, 48, 64, 0.45)"
                : "rgba(130, 146, 165, 0.45)";
            context.lineWidth = 1.2;

            for (let y = netTopY + 14; y < groundY - 4; y += 14) {
                context.beginPath();
                context.moveTo(poleLeft + 2, y);
                context.lineTo(poleLeft + netHalfWidth * 2 - 2, y);
                context.stroke();
            }

            // 蜂蜜金色網頂圓頭
            context.fillStyle = "#f4ad38";
            context.beginPath();
            context.arc(netX, netTopY + 2, netHalfWidth + 1.5, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = "rgba(255, 255, 255, 0.55)";
            context.beginPath();
            context.arc(netX - 2, netTopY - 0.5, 2.5, 0, Math.PI * 2);
            context.fill();
        }

        /* =========================================
           三花貓角色繪製（Calico Cat）
           ========================================= */

        function drawCalicoCat(cat) {
            const isLeft = cat.side === "left";
            const isDiving = cat.diveTimer > diveDuration - diveActiveTime;
            const isSpiking = cat.spikePoseTimer > 0;
            const heightAboveGround = Math.max(0, groundY - catRadius - cat.y);

            // 沙灘地面陰影
            const shadowScale = clamp(1 - heightAboveGround / 260, 0.45, 1);
            context.fillStyle = isDarkTheme()
                ? "rgba(0, 0, 0, 0.34)"
                : "rgba(105, 78, 38, 0.22)";
            context.beginPath();
            context.ellipse(
                cat.x,
                groundY + 5,
                (isDiving ? 38 : 29) * shadowScale,
                7 * shadowScale,
                0,
                0,
                Math.PI * 2
            );
            context.fill();

            // 配色：左側蜂蜜三花 vs 右側焦糖三花
            const colors = isLeft
                ? {
                    base: "#fffaf1",
                    shade: "#f3e7d3",
                    orange: "#f19b38",
                    darkPatch: "#3e2d28",
                    outline: "#3b2c27",
                    collar: "#f2b238",
                    bell: "#ffe17d",
                    cheek: "rgba(244, 134, 128, 0.55)"
                }
                : {
                    base: "#fff9f4",
                    shade: "#efe3d8",
                    orange: "#df7c4e",
                    darkPatch: "#37333d",
                    outline: "#342e38",
                    collar: "#4a9ee6",
                    bell: "#e8f2fc",
                    cheek: "rgba(244, 138, 148, 0.52)"
                };

            context.save();
            context.translate(cat.x, cat.y);

            // 跳躍／著地彈性變形
            const scaleX = 1 + cat.squash;
            const scaleY = 1 - cat.squash * 0.85;

            if (isDiving) {
                context.translate(0, 10);
                context.rotate(cat.diveDirection * 0.52);
                context.scale(1.16, 0.86);
            } else {
                const runBob =
                    cat.grounded && Math.abs(cat.velocityX) > 25
                        ? Math.abs(Math.sin(cat.runPhase)) * -3.5
                        : 0;
                const tilt = isSpiking
                    ? cat.facing * 0.26
                    : clamp(cat.velocityX / 1550, -0.14, 0.14);

                context.translate(0, runBob);
                context.rotate(tilt);
                context.scale(scaleX, scaleY);
            }

            // 依面向水平翻轉（讓臉、耳朵與動作統一朝向面向方向）
            const faceDir = cat.facing || (isLeft ? 1 : -1);
            context.scale(faceDir, 1);

            // 1. 尾巴（三花漸段色：奶白 → 橘 → 深棕尖端）
            const tailWag = Math.sin(sceneTime * 7 + (isLeft ? 0 : 2)) * 6;
            context.save();
            context.lineCap = "round";
            context.lineWidth = 10;
            context.strokeStyle = colors.outline;
            context.beginPath();
            context.moveTo(-21, 10);
            context.quadraticCurveTo(-37, 2 + tailWag * 0.5, -34, -13 + tailWag);
            context.stroke();

            context.lineWidth = 6.5;
            context.strokeStyle = colors.orange;
            context.beginPath();
            context.moveTo(-21, 10);
            context.quadraticCurveTo(-37, 2 + tailWag * 0.5, -34, -13 + tailWag);
            context.stroke();

            context.fillStyle = colors.darkPatch;
            context.beginPath();
            context.arc(-34, -13 + tailWag, 4.4, 0, Math.PI * 2);
            context.fill();
            context.restore();

            // 2. 貓耳朵（左耳深色三花、右耳蜂蜜橘三花）
            function drawEar(baseX, tipX, outerColor) {
                context.beginPath();
                context.moveTo(baseX - 9, -18);
                context.quadraticCurveTo(tipX, -42, baseX + 10, -21);
                context.closePath();
                context.fillStyle = outerColor;
                context.fill();
                context.lineWidth = 2.2;
                context.strokeStyle = colors.outline;
                context.stroke();

                // 粉紅內耳
                context.beginPath();
                context.moveTo(baseX - 4, -20);
                context.quadraticCurveTo(tipX, -33, baseX + 5, -22);
                context.closePath();
                context.fillStyle = "#f5b8bc";
                context.fill();
            }

            drawEar(-12, -21, isLeft ? colors.darkPatch : colors.orange);
            drawEar(12, 20, isLeft ? colors.orange : colors.darkPatch);

            // 3. 圓潤貓身體 + 三花花紋（使用 clip 確保斑紋俐落乾淨）
            context.save();
            context.beginPath();
            context.ellipse(0, 1, 29, 27, 0, 0, Math.PI * 2);
            context.fillStyle = colors.base;
            context.fill();
            context.clip();

            // 底部柔和立體陰影
            context.fillStyle = colors.shade;
            context.beginPath();
            context.ellipse(0, 21, 30, 14, 0, 0, Math.PI * 2);
            context.fill();

            // 三花橘色斑塊（額頭右側與背部）
            context.fillStyle = colors.orange;
            context.beginPath();
            context.ellipse(15, -18, 17, 14, 0.3, 0, Math.PI * 2);
            context.fill();

            context.beginPath();
            context.ellipse(-18, 14, 15, 11, -0.3, 0, Math.PI * 2);
            context.fill();

            // 三花深咖／炭黑斑塊（左側頭頂與腰側）
            context.fillStyle = colors.darkPatch;
            context.beginPath();
            context.ellipse(-17, -15, 15, 13, -0.35, 0, Math.PI * 2);
            context.fill();

            context.beginPath();
            context.ellipse(-25, 3, 11, 10, 0.2, 0, Math.PI * 2);
            context.fill();

            context.restore();

            // 身體外框
            context.beginPath();
            context.ellipse(0, 1, 29, 27, 0, 0, Math.PI * 2);
            context.lineWidth = 2.3;
            context.strokeStyle = colors.outline;
            context.stroke();

            // 4. 項圈與小鈴鐺（快速區分 1P 與 2P / 電腦）
            context.strokeStyle = colors.collar;
            context.lineWidth = 4;
            context.lineCap = "round";
            context.beginPath();
            context.arc(6, 10, 15, 0.45, Math.PI - 0.45);
            context.stroke();

            context.fillStyle = colors.bell;
            context.strokeStyle = colors.outline;
            context.lineWidth = 1.5;
            context.beginPath();
            context.arc(10, 24, 4.2, 0, Math.PI * 2);
            context.fill();
            context.stroke();

            // 5. 可愛小腳與擊球貓掌
            const pawSwing =
                cat.grounded && Math.abs(cat.velocityX) > 25
                    ? Math.sin(cat.runPhase) * 5
                    : 0;

            function drawPaw(x, y, radiusX, radiusY, angle) {
                context.save();
                context.translate(x, y);
                context.rotate(angle);
                context.fillStyle = colors.base;
                context.strokeStyle = colors.outline;
                context.lineWidth = 2;
                context.beginPath();
                context.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
                context.fill();
                context.stroke();
                context.restore();
            }

            if (isDiving) {
                drawPaw(24, -4, 9, 5.5, -0.2);
                drawPaw(-22, 14, 8, 5, 0.3);
            } else if (isSpiking) {
                // 殺球高舉揮掌動作
                drawPaw(21, -14, 8.5, 6, -0.55);
                drawPaw(-11, 24, 7, 5, 0.15);
            } else {
                drawPaw(-11 + pawSwing, 25, 7.5, 5, 0);
                drawPaw(12 - pawSwing, 25, 7.5, 5, 0);
                if (!cat.grounded) {
                    drawPaw(19, 3, 6.5, 5, -0.4);
                }
            }

            // 6. 表情（眼睛會微妙盯著排球看！）
            const lookDx = (ball.x - cat.x) * faceDir;
            const lookDy = ball.y - cat.y;
            const lookLen = Math.hypot(lookDx, lookDy) || 1;
            const pupilX = clamp((lookDx / lookLen) * 1.8, -1.8, 1.8);
            const pupilY = clamp((lookDy / lookLen) * 1.6, -1.6, 1.6);

            // 腮紅
            context.fillStyle = colors.cheek;
            context.beginPath();
            context.ellipse(-1, 3, 4.5, 2.7, 0, 0, Math.PI * 2);
            context.ellipse(21, 3, 4.5, 2.7, 0, 0, Math.PI * 2);
            context.fill();

            if (cat.mood === "happy") {
                // 得分開心 ^ ^ 眼
                context.strokeStyle = colors.outline;
                context.lineWidth = 2.3;
                context.lineCap = "round";

                context.beginPath();
                context.arc(3, -3, 4.2, Math.PI + 0.35, -0.35);
                context.stroke();

                context.beginPath();
                context.arc(17, -3, 4.2, Math.PI + 0.35, -0.35);
                context.stroke();
            } else if (cat.mood === "dizzy") {
                // 失分 > < 眼
                context.strokeStyle = colors.outline;
                context.lineWidth = 2.2;
                context.lineCap = "round";

                context.beginPath();
                context.moveTo(0, -6);
                context.lineTo(5, -3);
                context.lineTo(0, 0);
                context.moveTo(20, -6);
                context.lineTo(15, -3);
                context.lineTo(20, 0);
                context.stroke();
            } else {
                // 專注圓眼 + 高光
                [3, 17].forEach(eyeX => {
                    context.fillStyle = colors.outline;
                    context.beginPath();
                    context.arc(
                        eyeX + pupilX * 0.4,
                        -4 + pupilY * 0.4,
                        3.6,
                        0,
                        Math.PI * 2
                    );
                    context.fill();

                    context.fillStyle = "#ffffff";
                    context.beginPath();
                    context.arc(
                        eyeX + pupilX * 0.4 + 1.1,
                        -5.2 + pupilY * 0.4,
                        1.35,
                        0,
                        Math.PI * 2
                    );
                    context.fill();
                });

                if (isSpiking) {
                    // 殺球帥氣眉眼
                    context.strokeStyle = colors.outline;
                    context.lineWidth = 2;
                    context.lineCap = "round";
                    context.beginPath();
                    context.moveTo(0, -10);
                    context.lineTo(7, -7);
                    context.moveTo(20, -10);
                    context.lineTo(14, -7);
                    context.stroke();
                }
            }

            // 小粉鼻 + 貓咪 :3 嘴
            context.fillStyle = "#f2949c";
            context.beginPath();
            context.moveTo(8.5, 0);
            context.lineTo(11.5, 0);
            context.lineTo(10, 2.4);
            context.closePath();
            context.fill();

            context.strokeStyle = colors.outline;
            context.lineWidth = 1.7;
            context.lineCap = "round";
            context.beginPath();
            context.arc(7.5, 3.2, 2.5, 0.15, Math.PI - 0.15);
            context.stroke();
            context.beginPath();
            context.arc(12.5, 3.2, 2.5, 0.15, Math.PI - 0.15);
            context.stroke();

            // 細緻鬍鬚
            context.strokeStyle = "rgba(62, 45, 40, 0.55)";
            context.lineWidth = 1.2;
            context.beginPath();
            context.moveTo(-4, 1);
            context.lineTo(-12, 0);
            context.moveTo(-4, 4);
            context.lineTo(-12, 5.5);
            context.moveTo(23, 1);
            context.lineTo(30, 0);
            context.moveTo(23, 4);
            context.lineTo(30, 5.5);
            context.stroke();

            // 殺球閃光環
            if (isSpiking) {
                context.strokeStyle = "rgba(246, 179, 58, 0.72)";
                context.lineWidth = 2.5;
                context.beginPath();
                context.arc(16, -10, 15, -1.2, 0.9);
                context.stroke();
            }

            context.restore();
        }

        /* =========================================
           蜂蜜排球繪製
           ========================================= */

        function drawVolleyball() {
            // 地面投影（幫助判斷球落點）
            const heightRatio = clamp((groundY - ball.y) / 380, 0, 1);
            const shadowRadiusX = 24 * (1 - heightRatio * 0.58);
            const shadowRadiusY = 6 * (1 - heightRatio * 0.55);

            context.fillStyle = isDarkTheme()
                ? `rgba(0, 0, 0, ${0.34 - heightRatio * 0.18})`
                : `rgba(110, 82, 40, ${0.26 - heightRatio * 0.14})`;
            context.beginPath();
            context.ellipse(
                ball.x,
                groundY + 5,
                shadowRadiusX,
                shadowRadiusY,
                0,
                0,
                Math.PI * 2
            );
            context.fill();

            // 殺球殘影軌跡
            ballTrail.forEach((point, index) => {
                const ratio = (index + 1) / (ballTrail.length + 1);
                context.fillStyle = `rgba(245, 174, 53, ${point.alpha * 0.45})`;
                context.beginPath();
                context.arc(
                    point.x,
                    point.y,
                    ballRadius * (0.58 + ratio * 0.35),
                    0,
                    Math.PI * 2
                );
                context.fill();
            });

            // 殺球光暈
            if (ball.spiked) {
                const glow = context.createRadialGradient(
                    ball.x,
                    ball.y,
                    ballRadius * 0.6,
                    ball.x,
                    ball.y,
                    ballRadius * 1.65
                );
                glow.addColorStop(0, "rgba(255, 206, 86, 0.58)");
                glow.addColorStop(1, "rgba(255, 176, 48, 0)");
                context.fillStyle = glow;
                context.beginPath();
                context.arc(ball.x, ball.y, ballRadius * 1.65, 0, Math.PI * 2);
                context.fill();
            }

            // 排球本體（蜂蜜金 + 奶油白 + 焦糖橘三瓣拼片）
            context.save();
            context.translate(ball.x, ball.y);
            context.rotate(ball.angle);

            context.beginPath();
            context.arc(0, 0, ballRadius, 0, Math.PI * 2);
            context.fillStyle = "#fffaf0";
            context.fill();
            context.clip();

            const panelColors = ["#f6ba42", "#fff9ed", "#ec8c3c"];
            for (let index = 0; index < 3; index++) {
                context.save();
                context.rotate((index * Math.PI * 2) / 3);
                context.fillStyle = panelColors[index];
                context.beginPath();
                context.moveTo(0, 0);
                context.quadraticCurveTo(
                    ballRadius * 0.45,
                    -ballRadius * 0.45,
                    ballRadius * 1.1,
                    -ballRadius * 0.2
                );
                context.arc(0, 0, ballRadius * 1.15, -0.18, (Math.PI * 2) / 3 - 0.18);
                context.closePath();
                context.fill();

                context.strokeStyle = "rgba(88, 56, 30, 0.38)";
                context.lineWidth = 1.6;
                context.beginPath();
                context.moveTo(0, 0);
                context.quadraticCurveTo(
                    ballRadius * 0.45,
                    -ballRadius * 0.45,
                    ballRadius,
                    -ballRadius * 0.2
                );
                context.stroke();
                context.restore();
            }

            // 立體柔和陰影與高光
            const shading = context.createRadialGradient(
                -7,
                -8,
                3,
                0,
                0,
                ballRadius
            );
            shading.addColorStop(0, "rgba(255, 255, 255, 0.45)");
            shading.addColorStop(0.65, "rgba(255, 255, 255, 0)");
            shading.addColorStop(1, "rgba(74, 46, 20, 0.2)");
            context.fillStyle = shading;
            context.fillRect(-ballRadius, -ballRadius, ballRadius * 2, ballRadius * 2);

            context.restore();

            // 外框
            context.beginPath();
            context.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
            context.lineWidth = 2.2;
            context.strokeStyle = ball.spiked ? "#d97914" : "#4b3628";
            context.stroke();

            // 發球指示小箭頭
            if (rallyState === "serving") {
                const arrowBob = Math.sin(sceneTime * 10) * 4;
                context.fillStyle = "#f4a534";
                context.beginPath();
                context.moveTo(ball.x, ball.y - ballRadius - 12 + arrowBob);
                context.lineTo(ball.x - 7, ball.y - ballRadius - 22 + arrowBob);
                context.lineTo(ball.x + 7, ball.y - ballRadius - 22 + arrowBob);
                context.closePath();
                context.fill();
            }
        }

        function drawParticles() {
            particles.forEach(particle => {
                const alpha = clamp(particle.life / particle.maxLife, 0, 1);

                if (particle.ring) {
                    const progress = 1 - alpha;
                    const radius = 12 + particle.size * progress;
                    context.strokeStyle = particle.color;
                    context.globalAlpha = alpha * 0.85;
                    context.lineWidth = 3.2 * alpha;
                    context.beginPath();
                    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
                    context.stroke();
                    context.globalAlpha = 1;
                    return;
                }

                context.fillStyle = particle.color;
                context.globalAlpha = alpha;
                context.beginPath();
                context.arc(
                    particle.x,
                    particle.y,
                    particle.size * (0.45 + alpha * 0.55),
                    0,
                    Math.PI * 2
                );
                context.fill();
                context.globalAlpha = 1;
            });
        }

        function drawCanvasScoreboard() {
            const dark = isDarkTheme();
            const pillBg = dark
                ? "rgba(24, 28, 40, 0.68)"
                : "rgba(255, 255, 255, 0.78)";
            const pillBorder = dark
                ? "rgba(255, 255, 255, 0.14)"
                : "rgba(0, 0, 0, 0.08)";
            const textPrimary = dark ? "#f5f5f7" : "#1d1d1f";
            const textSecondary = dark ? "#c3c9d4" : "#6e6e73";

            function drawScorePill(x, y, label, score, accentColor) {
                const width = 124;
                const height = 42;
                context.fillStyle = pillBg;
                context.strokeStyle = pillBorder;
                context.lineWidth = 1;
                drawRoundedRect(x, y, width, height, 21);
                context.fill();
                context.stroke();

                context.fillStyle = accentColor;
                context.beginPath();
                context.arc(x + 19, y + height / 2, 5.5, 0, Math.PI * 2);
                context.fill();

                context.fillStyle = textSecondary;
                context.font =
                    "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
                context.textAlign = "left";
                context.textBaseline = "middle";
                context.fillText(label, x + 31, y + height / 2);

                context.fillStyle = textPrimary;
                context.font =
                    "700 20px -apple-system, BlinkMacSystemFont, sans-serif";
                context.textAlign = "right";
                context.fillText(String(score), x + width - 16, y + height / 2 + 0.5);
            }

            drawScorePill(18, 16, "蜂蜜貓", leftScore, "#f19b38");
            drawScorePill(
                worldWidth - 142,
                16,
                getRightPlayerLabel(),
                rightScore,
                "#4a9ee6"
            );

            // 中央目標分數標籤
            const centerWidth = 98;
            context.fillStyle = pillBg;
            context.strokeStyle = pillBorder;
            drawRoundedRect(worldWidth / 2 - centerWidth / 2, 20, centerWidth, 30, 15);
            context.fill();
            context.stroke();

            context.fillStyle = textSecondary;
            context.font =
                "600 12px -apple-system, BlinkMacSystemFont, sans-serif";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillText(`目標 ${targetScore} 分`, worldWidth / 2, 35.5);
        }

        function drawOverlay(title, subtitle) {
            const dark = isDarkTheme();

            context.fillStyle = dark
                ? "rgba(8, 12, 20, 0.54)"
                : "rgba(245, 245, 247, 0.45)";
            context.fillRect(0, 0, worldWidth, worldHeight);

            const cardWidth = 380;
            const cardHeight = 148;
            const cardX = (worldWidth - cardWidth) / 2;
            const cardY = (worldHeight - cardHeight) / 2 - 12;

            context.save();
            context.shadowColor = "rgba(0, 0, 0, 0.16)";
            context.shadowBlur = 28;
            context.shadowOffsetY = 10;
            context.fillStyle = dark
                ? "rgba(28, 28, 30, 0.94)"
                : "rgba(255, 255, 255, 0.94)";
            drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 24);
            context.fill();
            context.restore();

            context.strokeStyle = dark
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(0, 0, 0, 0.08)";
            context.lineWidth = 1;
            drawRoundedRect(cardX, cardY, cardWidth, cardHeight, 24);
            context.stroke();

            context.fillStyle = dark ? "#f5f5f7" : "#1d1d1f";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.font =
                "700 28px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(title, worldWidth / 2, cardY + 56);

            context.fillStyle = dark ? "#a1a1a6" : "#6e6e73";
            context.font =
                "500 15px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(subtitle, worldWidth / 2, cardY + 100);
        }

        function draw() {
            context.save();

            if (shakeTimer > 0 && !paused) {
                const intensity = (shakeTimer / 0.16) * 4.5;
                const offsetX = (Math.random() * 2 - 1) * intensity;
                const offsetY = (Math.random() * 2 - 1) * intensity;
                context.translate(offsetX, offsetY);
            }

            drawBackground();
            drawNet();
            drawCalicoCat(leftCat);
            drawCalicoCat(rightCat);
            drawVolleyball();
            drawParticles();
            drawCanvasScoreboard();

            context.restore();

            if (paused) {
                drawOverlay(
                    "已暫停",
                    "按 P 鍵或平台暫停按鈕繼續比賽"
                );
            } else if (matchOver) {
                const leftWon = leftScore >= targetScore;
                const title = leftWon
                    ? "蜂蜜貓獲勝！"
                    : gameMode === "cpu"
                        ? "比賽結束"
                        : "2P 焦糖貓獲勝！";
                drawOverlay(
                    title,
                    `${leftScore} : ${rightScore}　按「重新開始」或 R 鍵再戰`
                );
            }
        }

        /* =========================================
           遊戲主迴圈
           ========================================= */

        function animationLoop(timestamp) {
            if (destroyed || paused) {
                animationFrameId = null;
                return;
            }

            if (previousFrameTime === null) {
                previousFrameTime = timestamp;
            }

            const deltaSeconds = Math.min(
                (timestamp - previousFrameTime) / 1000,
                0.032
            );
            previousFrameTime = timestamp;

            update(deltaSeconds);
            draw();

            if (!destroyed && !paused) {
                animationFrameId =
                    window.requestAnimationFrame(animationLoop);
            } else {
                animationFrameId = null;
            }
        }

        function startAnimation() {
            if (animationFrameId !== null || destroyed || paused) {
                return;
            }

            previousFrameTime = null;
            animationFrameId = window.requestAnimationFrame(animationLoop);
        }

        function stopAnimation() {
            if (animationFrameId !== null) {
                window.cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
        }

        /* =========================================
           事件處理
           ========================================= */

        function getNormalizedKey(event) {
            return api.utils && typeof api.utils.normalizeKeyboardKey === "function"
                ? api.utils.normalizeKeyboardKey(event)
                : event.key.toLowerCase();
        }

        function handleKeyDown(event) {
            if (event.ctrlKey || event.altKey || event.metaKey) {
                return;
            }

            const key = getNormalizedKey(event);

            if (
                event.target instanceof HTMLElement &&
                (
                    event.target.isContentEditable ||
                    event.target.closest("input, textarea, select") ||
                    (
                        event.target.closest("button") &&
                        (key === "enter" || key === " ")
                    )
                )
            ) {
                return;
            }

            if (key === "p" && !event.repeat && !matchOver) {
                event.preventDefault();
                togglePause();
                api.reportValidAction?.();
                return;
            }

            const controlKeys = [
                "arrowleft",
                "arrowright",
                "arrowup",
                "arrowdown",
                "a",
                "d",
                "w",
                "s",
                " ",
                "enter",
                "z",
                "f",
                "/"
            ];

            if (!controlKeys.includes(key) || matchOver) {
                return;
            }

            event.preventDefault();
            pressedKeys.add(key);

            if (paused) {
                return;
            }

            if (!event.repeat) {
                api.reportValidAction?.();

                if (gameMode === "cpu") {
                    if (key === "w" || key === "arrowup") {
                        tryJump(leftCat);
                    } else if (
                        key === " " ||
                        key === "enter" ||
                        key === "z" ||
                        key === "f"
                    ) {
                        tryAction(leftCat, getLeftHorizontalInput());
                    }
                } else {
                    // 雙人對戰：1P (WASD + F/Space/Z)、2P (方向鍵 + Enter / /)
                    if (key === "w") {
                        tryJump(leftCat);
                    } else if (key === "f" || key === " " || key === "z") {
                        tryAction(leftCat, getLeftHorizontalInput());
                    } else if (key === "arrowup") {
                        tryJump(rightCat);
                    } else if (key === "enter" || key === "/") {
                        tryAction(rightCat, getRightHorizontalInput());
                    }
                }
            }

            startAnimation();
        }

        function handleKeyUp(event) {
            pressedKeys.delete(getNormalizedKey(event));
            pressedKeys.delete(event.key.toLowerCase());
        }

        function handleCanvasPointerDown(event) {
            event.preventDefault();

            if (event.pointerType === "touch") {
                wrapper.classList.add("is-touch");
                statusElement.textContent = getDefaultStatusText();
            }
        }

        function handleWindowBlur() {
            pressedKeys.clear();
            heldPointers.clear();
            buttonBindings.forEach(({ button }) => {
                button.classList.remove("is-pressed");
            });
        }

        function handleModeChange() {
            gameMode = modeField.select.value === "pvp" ? "pvp" : "cpu";
            window.MiniArcadeStorage.setSetting(MODE_SETTING, gameMode);
            modeField.select.blur();
            resetMatch();
        }

        function handleDifficultyChange() {
            const selected = difficultyField.select.value;
            if (Object.prototype.hasOwnProperty.call(difficultyPresets, selected)) {
                difficulty = selected;
                window.MiniArcadeStorage.setSetting(
                    DIFFICULTY_SETTING,
                    difficulty
                );
                difficultyField.select.blur();
                resetMatch();
            }
        }

        function handleTargetChange() {
            const selected = Number(targetField.select.value);
            if (targetScoreOptions.includes(selected)) {
                targetScore = selected;
                window.MiniArcadeStorage.setSetting(
                    TARGET_SCORE_SETTING,
                    targetScore
                );
                targetField.select.blur();
                resetMatch();
            }
        }

        /* =========================================
           平台生命週期 API
           ========================================= */

        function togglePause() {
            if (destroyed || matchOver) {
                return;
            }

            paused = !paused;

            if (paused) {
                stopAnimation();
                statusElement.textContent = "已暫停";
            } else {
                statusElement.textContent = getDefaultStatusText();
                startAnimation();
            }

            draw();
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            stopAnimation();
            pressedKeys.clear();
            heldPointers.clear();

            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("keyup", handleKeyUp);
            window.removeEventListener("blur", handleWindowBlur);
            canvas.removeEventListener("pointerdown", handleCanvasPointerDown);
            modeField.select.removeEventListener("change", handleModeChange);
            difficultyField.select.removeEventListener(
                "change",
                handleDifficultyChange
            );
            targetField.select.removeEventListener("change", handleTargetChange);

            buttonBindings.forEach(binding => {
                binding.button.removeEventListener(
                    "pointerdown",
                    binding.pointerDown
                );
                binding.button.removeEventListener(
                    "pointerup",
                    binding.pointerUp
                );
                binding.button.removeEventListener(
                    "pointercancel",
                    binding.pointerUp
                );
                binding.button.removeEventListener(
                    "lostpointercapture",
                    binding.pointerUp
                );
            });
        }

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", handleWindowBlur);
        canvas.addEventListener("pointerdown", handleCanvasPointerDown);
        modeField.select.addEventListener("change", handleModeChange);
        difficultyField.select.addEventListener(
            "change",
            handleDifficultyChange
        );
        targetField.select.addEventListener("change", handleTargetChange);

        updateHud();
        api.updateScore(0);
        resetRally("left");
        draw();
        startAnimation();

        return {
            togglePause,
            isPaused: () => paused,
            refresh: draw,
            destroy
        };
    }
};

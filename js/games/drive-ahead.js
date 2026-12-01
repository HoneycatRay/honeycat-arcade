/**
 * Mini Arcade
 * Drive Ahead! Game
 */

window.MiniArcadeGames = window.MiniArcadeGames || {};

window.MiniArcadeGames.driveAhead = {

    id: "drive-ahead",

    name: "Drive Ahead!",

    icon: "🏎️",

    description: "駕駛特技車跳躍衝撞，撞中對手駕駛頭部得分，先拿 3 分獲勝。",

    category: "Racing",

    instructions: `
        <p><strong>遊戲目標</strong></p>

        <p>
            在原創的側視角競技場中與對手對戰。
            利用加速與跳躍撞中對手駕駛的頭部得分，先取得 3 分即可獲勝。
        </p>

        <p><strong>鍵盤操作</strong></p>

        <ul>
            <li>← / A：向左行駛</li>
            <li>→ / D：向右行駛</li>
            <li>↑ / W / 空白鍵：跳躍</li>
            <li>手機或平板：拖曳左側虛擬搖桿控制左右移動（向上推或點擊右側「跳」按鈕可跳躍）</li>
        </ul>

        <p><strong>勝負規則</strong></p>

        <ul>
            <li>只有撞中對手駕駛頭部才得 1 分，一般車身碰撞不會得分。</li>
            <li>每次得分後會重置回合，先取得 3 分的一方獲勝。</li>
            <li>同一瞬間雙方互中頭部時各得 1 分；若因此成為 3 : 3，將進入加賽（突然死亡），先命中對手頭部者獲勝。</li>
            <li>若加賽再次同時互中頭部，將重打加賽直到分出勝負。</li>
        </ul>
    `,

    launch(container, api) {
        const worldWidth = 820;
        const worldHeight = 500;
        const groundY = 402;
        const carWidth = 82;
        const carHeight = 38;
        const carHalfWidth = carWidth / 2;
        const carHalfHeight = carHeight / 2;
        const gravity = 1180;
        const acceleration = 690;
        const maximumSpeed = 335;
        const jumpVelocity = -485;
        const winsNeeded = 3;
        const headRadius = 10;
        const headHitReach = 22;
        const roundPause = 1.35;
        const palette = {
            player: {
                body: "#288f91",
                light: "#64c5ba",
                dark: "#17666c",
                glass: "#bde9e1",
                wheel: "#28363c"
            },
            rival: {
                body: "#d65c49",
                light: "#f18d67",
                dark: "#93403d",
                glass: "#ffe0bd",
                wheel: "#33333a"
            }
        };

        const wrapper = document.createElement("section");
        const canvas = document.createElement("canvas");
        const hud = document.createElement("div");
        const roundDisplay = document.createElement("span");
        const overtimeBadge = document.createElement("span");
        const statusElement = document.createElement("p");
        const controls = document.createElement("div");
        const buttonBindings = [];
        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error(
                "Mini Arcade：瀏覽器無法建立 Drive Ahead! 畫布。"
            );
        }

        wrapper.className = "drive-ahead-game";
        canvas.className = "drive-ahead-canvas";
        canvas.width = worldWidth;
        canvas.height = worldHeight;
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "img");
        canvas.setAttribute(
            "aria-label",
            "Drive Ahead! 側視角車輛競技場"
        );

        hud.className = "drive-ahead-hud";
        roundDisplay.className = "drive-ahead-rounds";
        roundDisplay.setAttribute("aria-live", "polite");
        overtimeBadge.className = "drive-ahead-overtime";
        overtimeBadge.textContent = "加賽 · 先中者勝";
        overtimeBadge.hidden = true;
        statusElement.className = "drive-ahead-status";
        statusElement.setAttribute("aria-live", "polite");
        controls.className = "drive-ahead-controls";
        controls.setAttribute("aria-label", "駕駛操作");

        wrapper.appendChild(hud);
        wrapper.appendChild(canvas);
        wrapper.appendChild(statusElement);
        wrapper.appendChild(controls);
        hud.appendChild(roundDisplay);
        hud.appendChild(overtimeBadge);
        container.appendChild(wrapper);

        const pressedKeys = new Set();
        const heldPointers = new Map();
        let joystickInput = { x: 0, y: 0, active: false };
        let playerWins = 0;
        let rivalWins = 0;
        let player = createCar("player", 190, 1);
        let rival = createCar("rival", 630, -1);
        let animationFrameId = null;
        let previousFrameTime = null;
        let roundTimer = 0;
        let rivalAI = null;
        let arenaTime = 0;
        let paused = false;
        let overtime = false;
        let roundInProgress = true;
        let matchOver = false;
        let destroyed = false;
        let flashTimer = 0;
        let lastImpact = null;

        function createCar(team, x, facing) {
            return {
                team,
                x,
                y: groundY - carHalfHeight,
                velocityX: 0,
                velocityY: 0,
                angle: 0,
                angularVelocity: 0,
                facing,
                grounded: true
            };
        }

        function createVirtualJoystick({
            label,
            deadzone = 0.18,
            isDisabled,
            onTouchDetected,
            onChange
        }) {
            const root = document.createElement("div");
            const base = document.createElement("div");
            const knob = document.createElement("div");
            const hintLeft = document.createElement("span");
            const hintUp = document.createElement("span");
            const hintRight = document.createElement("span");

            root.className = "drive-ahead-joystick";
            root.setAttribute("role", "group");
            root.setAttribute("aria-label", label);
            base.className = "drive-ahead-joystick-base";
            knob.className = "drive-ahead-joystick-knob";
            hintLeft.className = "drive-ahead-joystick-hint is-left";
            hintLeft.textContent = "←";
            hintLeft.setAttribute("aria-hidden", "true");
            hintUp.className = "drive-ahead-joystick-hint is-up";
            hintUp.textContent = "↑";
            hintUp.setAttribute("aria-hidden", "true");
            hintRight.className = "drive-ahead-joystick-hint is-right";
            hintRight.textContent = "→";
            hintRight.setAttribute("aria-hidden", "true");

            base.appendChild(hintLeft);
            base.appendChild(hintUp);
            base.appendChild(hintRight);
            base.appendChild(knob);
            root.appendChild(base);

            let activePointerId = null;

            function emit(x, y, active) {
                onChange?.({ x, y, active });
            }

            function updateFromClientPoint(clientX, clientY) {
                const rect = base.getBoundingClientRect();
                const knobWidth = knob.offsetWidth || 44;
                const maxRadius = Math.max(
                    16,
                    (Math.min(rect.width, rect.height) - knobWidth) / 2
                );
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                let dx = clientX - centerX;
                let dy = clientY - centerY;
                const distance = Math.hypot(dx, dy);

                if (distance > maxRadius && distance > 0) {
                    const scale = maxRadius / distance;
                    dx *= scale;
                    dy *= scale;
                }

                knob.style.transform = `translate(${dx}px, ${dy}px)`;

                const rawX = maxRadius > 0 ? dx / maxRadius : 0;
                const rawY = maxRadius > 0 ? dy / maxRadius : 0;
                const magnitude = Math.hypot(rawX, rawY);

                if (magnitude < deadzone) {
                    emit(0, 0, true);
                    return;
                }

                emit(
                    Math.max(-1, Math.min(1, rawX)),
                    Math.max(-1, Math.min(1, rawY)),
                    true
                );
            }

            function reset() {
                if (
                    activePointerId !== null &&
                    typeof base.hasPointerCapture === "function" &&
                    base.hasPointerCapture(activePointerId)
                ) {
                    base.releasePointerCapture(activePointerId);
                }

                activePointerId = null;
                base.classList.remove("is-active");
                knob.style.transform = "translate(0px, 0px)";
                emit(0, 0, false);
            }

            const handlePointerDown = event => {
                if (event.button !== undefined && event.button !== 0) {
                    return;
                }

                event.preventDefault();

                if (event.pointerType === "touch") {
                    onTouchDetected?.();
                }

                if (isDisabled?.()) {
                    return;
                }

                activePointerId = event.pointerId;
                base.classList.add("is-active");

                try {
                    base.setPointerCapture(event.pointerId);
                } catch {
                    // Synthetic events without an active pointer may not support capture.
                }

                updateFromClientPoint(event.clientX, event.clientY);
            };

            const handlePointerMove = event => {
                if (event.pointerId !== activePointerId) {
                    return;
                }

                event.preventDefault();

                if (isDisabled?.()) {
                    reset();
                    return;
                }

                updateFromClientPoint(event.clientX, event.clientY);
            };

            const handlePointerEnd = event => {
                if (event.pointerId !== activePointerId) {
                    return;
                }

                reset();
            };

            base.addEventListener("pointerdown", handlePointerDown);
            base.addEventListener("pointermove", handlePointerMove);
            base.addEventListener("pointerup", handlePointerEnd);
            base.addEventListener("pointercancel", handlePointerEnd);
            base.addEventListener("lostpointercapture", handlePointerEnd);

            function destroy() {
                reset();
                base.removeEventListener("pointerdown", handlePointerDown);
                base.removeEventListener("pointermove", handlePointerMove);
                base.removeEventListener("pointerup", handlePointerEnd);
                base.removeEventListener("pointercancel", handlePointerEnd);
                base.removeEventListener(
                    "lostpointercapture",
                    handlePointerEnd
                );
            }

            return {
                element: root,
                reset,
                destroy
            };
        }

        function createControl(label, keys, isJump = false) {
            const button = document.createElement("button");

            button.className = isJump
                ? "drive-ahead-control drive-ahead-jump"
                : "drive-ahead-control";
            button.type = "button";
            button.textContent = label;
            button.setAttribute(
                "aria-label",
                isJump
                    ? "跳躍"
                    : label === "←"
                        ? "向左行駛"
                        : "向右行駛"
            );

            const pointerDown = event => {
                event.preventDefault();

                if (event.pointerType === "touch") {
                    wrapper.classList.add("is-touch");
                }

                if (destroyed || paused || matchOver) {
                    return;
                }

                try {
                    button.setPointerCapture(event.pointerId);
                } catch {
                    // Synthetic events without an active pointer may not support capture.
                }

                heldPointers.set(event.pointerId, keys);

                if (isJump) {
                    if (jump(player)) {
                        api.reportValidAction?.();
                    }
                }

                button.classList.add("is-pressed");
            };

            const pointerUp = event => {
                heldPointers.delete(event.pointerId);
                button.classList.remove("is-pressed");
            };

            button.addEventListener("pointerdown", pointerDown);
            button.addEventListener("pointerup", pointerUp);
            button.addEventListener("pointercancel", pointerUp);
            button.addEventListener("lostpointercapture", pointerUp);
            controls.appendChild(button);
            buttonBindings.push({
                button,
                pointerDown,
                pointerUp
            });
        }

        const joystick = createVirtualJoystick({
            label: "駕駛虛擬搖桿",
            isDisabled: () => destroyed || paused || matchOver,
            onTouchDetected: () => wrapper.classList.add("is-touch"),
            onChange: nextState => {
                const wasActive = joystickInput.active;
                joystickInput = nextState;

                if (!wasActive && nextState.active && roundInProgress) {
                    api.reportValidAction?.();
                }

                if (nextState.active && nextState.y <= -0.55) {
                    jump(player);
                }
            }
        });

        controls.appendChild(joystick.element);
        createControl("跳", ["jump"], true);

        function isKeyDown(...keys) {
            return keys.some(key => pressedKeys.has(key));
        }

        function getPointerInputs() {
            const inputs = new Set();

            heldPointers.forEach(keys => {
                keys.forEach(key => inputs.add(key));
            });

            return inputs;
        }

        function clearInputs() {
            pressedKeys.clear();
            heldPointers.forEach((_, pointerId) => {
                buttonBindings.forEach(({ button }) => {
                    if (
                        typeof button.hasPointerCapture === "function" &&
                        button.hasPointerCapture(pointerId)
                    ) {
                        button.releasePointerCapture(pointerId);
                    }
                });
            });
            heldPointers.clear();
            buttonBindings.forEach(({ button }) => {
                button.classList.remove("is-pressed");
            });
            joystick.reset();
        }

        function updateHud() {
            roundDisplay.textContent =
                `你 ${playerWins} : ${rivalWins} 對手`;
            overtimeBadge.hidden = !overtime;
        }

        function resetRound() {
            player = createCar("player", 190, 1);
            rival = createCar("rival", 630, -1);
            resetRivalAI({
                openingDelay: overtime
                    ? AI_CONFIG.timing.overtimeOpeningDelay
                    : AI_CONFIG.timing.roundOpeningDelay
            });
            roundInProgress = true;
            lastImpact = null;
            flashTimer = 0;
            statusElement.textContent = overtime
                ? "加賽開始！先命中對手頭部者獲勝。"
                : "跳躍或衝撞對手駕駛頭部即可得分！";
        }

        function finishMatch(playerWon, message) {
            matchOver = true;
            roundTimer = 0;
            clearInputs();
            resetRivalAI();
            statusElement.textContent =
                message ||
                (
                    playerWon
                        ? "比賽獲勝！按平台「重新開始」再來一場。"
                        : "比賽結束！按平台「重新開始」再挑戰。"
                );
            api.recordScore(playerWins);
        }

        function handleHeadHit(playerHitRivalHead, rivalHitPlayerHead) {
            if (!roundInProgress || matchOver) {
                return;
            }

            roundInProgress = false;
            roundTimer = roundPause;
            flashTimer = 0.24;
            resetRivalAI({
                openingDelay: AI_CONFIG.timing.roundOpeningDelay
            });

            const rivalHead = getHeadPosition(rival);
            const playerHead = getHeadPosition(player);

            if (playerHitRivalHead && rivalHitPlayerHead) {
                lastImpact = {
                    x: (playerHead.x + rivalHead.x) / 2,
                    y: (playerHead.y + rivalHead.y) / 2
                };
            } else if (playerHitRivalHead) {
                lastImpact = {
                    x: rivalHead.x,
                    y: rivalHead.y
                };
            } else {
                lastImpact = {
                    x: playerHead.x,
                    y: playerHead.y
                };
            }

            if (overtime) {
                if (playerHitRivalHead && rivalHitPlayerHead) {
                    statusElement.textContent =
                        "加賽同時命中頭部！重打加賽，先命中對手頭部者獲勝！";
                    updateHud();
                    return;
                }

                if (playerHitRivalHead) {
                    playerWins++;
                    updateHud();
                    api.updateScore(playerWins);
                    finishMatch(
                        true,
                        "加賽命中對手頭部！你贏得比賽！按平台「重新開始」再來一場。"
                    );
                } else {
                    rivalWins++;
                    updateHud();
                    api.updateScore(playerWins);
                    finishMatch(
                        false,
                        "加賽被對手命中頭部，比賽結束！按平台「重新開始」再挑戰。"
                    );
                }

                return;
            }

            if (playerHitRivalHead) {
                playerWins++;
            }

            if (rivalHitPlayerHead) {
                rivalWins++;
            }

            api.updateScore(playerWins);

            if (playerWins >= winsNeeded && rivalWins >= winsNeeded) {
                overtime = true;
                statusElement.textContent =
                    `雙方同時命中頭部（${playerWins} : ${rivalWins}）！進入加賽，先命中對手頭部者獲勝！`;
                updateHud();
                return;
            }

            updateHud();

            if (playerWins >= winsNeeded) {
                finishMatch(true);
                return;
            }

            if (rivalWins >= winsNeeded) {
                finishMatch(false);
                return;
            }

            if (playerHitRivalHead && rivalHitPlayerHead) {
                statusElement.textContent =
                    `雙方同時命中頭部！各得 1 分（${playerWins} : ${rivalWins}）。`;
            } else if (playerHitRivalHead) {
                statusElement.textContent =
                    `命中對手頭部！你得 1 分（${playerWins} : ${rivalWins}）。`;
            } else {
                statusElement.textContent =
                    `對手命中了你的頭部（${playerWins} : ${rivalWins}），再接再厲！`;
            }
        }

        function getHeadPosition(car) {
            const localX = car.facing > 0 ? 3 : -3;
            const localY = -carHeight * 0.5;
            const cos = Math.cos(car.angle);
            const sin = Math.sin(car.angle);

            return {
                x: car.x + localX * cos - localY * sin,
                y: car.y + localX * sin + localY * cos,
                radius: headRadius
            };
        }

        function didCarHitHead(attacker, target) {
            const head = getHeadPosition(target);
            const dx = head.x - attacker.x;
            const dy = head.y - attacker.y;
            const cos = Math.cos(-attacker.angle);
            const sin = Math.sin(-attacker.angle);
            const localX = dx * cos - dy * sin;
            const localY = dx * sin + dy * cos;

            const minX =
                -carHalfWidth +
                2 -
                (attacker.facing < 0 ? headHitReach : 0);
            const maxX =
                carHalfWidth -
                2 +
                (attacker.facing > 0 ? headHitReach : 0);
            const minY = -12;
            const maxY = carHalfHeight + 10;

            const closestX = Math.max(minX, Math.min(maxX, localX));
            const closestY = Math.max(minY, Math.min(maxY, localY));
            const offsetX = localX - closestX;
            const offsetY = localY - closestY;

            return (
                offsetX * offsetX + offsetY * offsetY <=
                head.radius * head.radius
            );
        }

        function resolveCarCollision() {
            const playerHitRivalHead = didCarHitHead(player, rival);
            const rivalHitPlayerHead = didCarHitHead(rival, player);

            if (playerHitRivalHead || rivalHitPlayerHead) {
                handleHeadHit(playerHitRivalHead, rivalHitPlayerHead);
                return;
            }

            const horizontalDistance = rival.x - player.x;
            const verticalDistance = rival.y - player.y;

            if (
                Math.abs(horizontalDistance) >= carWidth - 12 ||
                Math.abs(verticalDistance) >= carHeight + 7
            ) {
                return;
            }

            const sign = horizontalDistance >= 0 ? 1 : -1;
            const penetration =
                carWidth - 12 - Math.abs(horizontalDistance);
            const separation = penetration / 2 + 1;

            player.x -= sign * separation;
            rival.x += sign * separation;

            const closingSpeed = Math.max(
                0,
                (player.velocityX - rival.velocityX) * sign
            );

            if (closingSpeed > 0) {
                const bounce = Math.min(closingSpeed * 0.44, 215);
                player.velocityX -= sign * bounce;
                rival.velocityX += sign * bounce;
            }

            player.angularVelocity -= sign * Math.min(
                closingSpeed / 460,
                1.4
            );
            rival.angularVelocity += sign * Math.min(
                closingSpeed / 460,
                1.4
            );
        }

        function jump(car) {
            if (
                destroyed ||
                paused ||
                matchOver ||
                !roundInProgress ||
                !car.grounded
            ) {
                return false;
            }

            car.velocityY = jumpVelocity;
            car.grounded = false;
            car.angularVelocity += car.facing * 0.5;
            return true;
        }

        function updateCar(car, deltaSeconds, directionInput) {
            if (directionInput !== 0) {
                car.velocityX +=
                    acceleration * directionInput * deltaSeconds;
                car.facing = directionInput > 0 ? 1 : -1;

                if (!car.grounded) {
                    car.angularVelocity +=
                        directionInput * 0.72 * deltaSeconds;
                }
            } else {
                const friction = car.grounded ? 0.84 : 0.98;
                car.velocityX *= Math.pow(
                    friction,
                    deltaSeconds * 60
                );
            }

            car.velocityX = Math.max(
                -maximumSpeed,
                Math.min(maximumSpeed, car.velocityX)
            );

            car.velocityY += gravity * deltaSeconds;
            car.x += car.velocityX * deltaSeconds;
            car.y += car.velocityY * deltaSeconds;
            car.angle += car.angularVelocity * deltaSeconds;

            if (car.y + carHalfHeight >= groundY) {
                car.y = groundY - carHalfHeight;

                if (car.velocityY > 80) {
                    car.angularVelocity +=
                        Math.sign(car.velocityY) *
                        Math.sign(car.angle || car.facing) *
                        Math.min(car.velocityY / 1600, 0.8);
                }

                car.velocityY = 0;
                car.grounded = true;
                car.angularVelocity *= Math.pow(
                    0.84,
                    deltaSeconds * 60
                );
                car.angle *= Math.pow(
                    0.88,
                    deltaSeconds * 60
                );
            } else {
                car.grounded = false;
                car.angularVelocity *= Math.pow(
                    0.995,
                    deltaSeconds * 60
                );
            }

            if (car.x < carHalfWidth + 12) {
                car.x = carHalfWidth + 12;
                car.velocityX = Math.max(0, car.velocityX) * 0.46;
                car.angularVelocity += 0.22;
            } else if (car.x > worldWidth - carHalfWidth - 12) {
                car.x = worldWidth - carHalfWidth - 12;
                car.velocityX = Math.min(0, car.velocityX) * 0.46;
                car.angularVelocity -= 0.22;
            }

            if (Math.abs(car.angle) > Math.PI * 4) {
                car.angle %= Math.PI * 2;
            }
        }

        const AI_CONFIG = Object.freeze({
            timing: Object.freeze({
                roundOpeningDelay: 0.28,
                overtimeOpeningDelay: 0.2,
                resumeGrace: 0.18,
                decisionIntervalMin: 0.11,
                decisionIntervalMax: 0.19,
                urgentReactionDelay: 0.075,
                jumpCooldownMin: 0.72,
                jumpCooldownMax: 1.12,
                directionHoldTime: 0.14
            }),
            arena: Object.freeze({
                wallPadding: 12,
                wallMargin: 78,
                cornerTrapRange: 215,
                centerBiasDeadzone: 28,
                escapeRoomThreshold: 112
            }),
            offense: Object.freeze({
                approachThrottle: 0.9,
                pounceThrottle: 1,
                idealSpacingMin: 118,
                hopStrikeMinDist: 82,
                hopStrikeMaxDist: 146,
                pounceMinDist: 158,
                pounceMaxDist: 268,
                pounceMinSpeed: 135,
                pounceChance: 0.62,
                hopStrikeChance: 0.52,
                airAimDeadzone: 18,
                pounceHoldMin: 0.3,
                approachHoldMin: 0.22,
                pounceLeadMin: 0.06,
                pounceLeadMax: 0.24
            }),
            defense: Object.freeze({
                aerialThreatMinHeight: 14,
                aerialDropDangerRadius: 112,
                aerialThreatMaxTime: 0.62,
                passUnderMinHeight: 74,
                groundRushDist: 152,
                groundRushClosingSpeed: 185,
                backTurnDangerDist: 128,
                backTurnRushSpeed: 90,
                evadeThrottle: 0.96,
                evadeHoldMin: 0.24,
                cornerEscapeHoldMin: 0.34,
                cornerJumpRange: 195,
                counterJumpChance: 0.45,
                maxSafeAirTilt: 1.05,
                tiltRecoveryStrength: 0.75
            }),
            fairness: Object.freeze({
                aimJitter: 18,
                feintChance: 0.24,
                feintHoldMin: 0.22,
                feintHoldMax: 0.34,
                feintCooldown: 1.6,
                feintThrottle: 0.78,
                directionDeadzone: 26
            }),
            antiCheese: Object.freeze({
                campMoveThreshold: 34,
                campTriggerTime: 1.25,
                jumpSpamIncrement: 1,
                jumpSpamDecayRate: 0.34,
                jumpSpamThreshold: 2.1,
                stalemateTriggerTime: 3.1,
                engageResetDist: 130
            }),
            antiStuck: Object.freeze({
                sampleInterval: 0.24,
                minDisplacement: 14,
                stuckTriggerTime: 0.56,
                recoverDuration: 0.42,
                recoverThrottle: 0.95
            }),
            overtime: Object.freeze({
                decisionIntervalScale: 0.86,
                jumpCooldownScale: 0.88,
                aimJitterScale: 0.72,
                pounceChanceBonus: 0.12
            })
        });

        function clampValue(value, min, max) {
            return Math.max(min, Math.min(max, value));
        }

        function randomBetween(min, max) {
            return min + Math.random() * (max - min);
        }

        function normalizeAngle(angle) {
            let normalized = angle % (Math.PI * 2);

            if (normalized > Math.PI) {
                normalized -= Math.PI * 2;
            } else if (normalized < -Math.PI) {
                normalized += Math.PI * 2;
            }

            return normalized;
        }

        function createRivalAIState(openingDelay) {
            const initialDelay =
                openingDelay ?? AI_CONFIG.timing.roundOpeningDelay;

            return {
                mode: "approach",
                modeTimer: 0,
                decisionTimer: initialDelay,
                jumpCooldown: Math.max(initialDelay, 0.36),
                moveDirection: 0,
                directionHoldTimer: 0,
                pendingJump: false,
                aimNoise: 0,
                feintCooldownTimer: 0,
                playerAnchorX: player ? player.x : 190,
                playerCampTimer: 0,
                playerJumpSpam: 0,
                wasPlayerGrounded: player ? player.grounded : true,
                stalemateTimer: 0,
                stuckSampleX: rival ? rival.x : 630,
                stuckSampleTimer: 0,
                stuckTimer: 0
            };
        }

        function resetRivalAI(options = {}) {
            const openingDelay =
                options.openingDelay ?? AI_CONFIG.timing.roundOpeningDelay;

            rivalAI = createRivalAIState(openingDelay);
        }

        function setRivalMoveDirection(ai, nextDirection, force = false) {
            const clamped = clampValue(nextDirection, -1, 1);
            const currentSign = Math.sign(ai.moveDirection);
            const nextSign = Math.sign(clamped);

            if (
                !force &&
                currentSign !== 0 &&
                nextSign !== 0 &&
                currentSign !== nextSign &&
                ai.directionHoldTimer > 0
            ) {
                return;
            }

            if (nextSign !== currentSign) {
                ai.directionHoldTimer = AI_CONFIG.timing.directionHoldTime;
            }

            ai.moveDirection = clamped;
        }

        function predictPlayerLanding(playerCar) {
            const minWallX = carHalfWidth + AI_CONFIG.arena.wallPadding;
            const maxWallX =
                worldWidth - carHalfWidth - AI_CONFIG.arena.wallPadding;
            const targetY = groundY - carHalfHeight - 24;
            const halfGravity = 0.5 * gravity;
            const discriminant =
                playerCar.velocityY * playerCar.velocityY -
                4 * halfGravity * (playerCar.y - targetY);

            let timeToDrop = 0.08;

            if (discriminant >= 0) {
                timeToDrop = clampValue(
                    (-playerCar.velocityY + Math.sqrt(discriminant)) / gravity,
                    0.06,
                    0.85
                );
            }

            const predictedX = clampValue(
                playerCar.x + playerCar.velocityX * timeToDrop,
                minWallX,
                maxWallX
            );

            return {
                timeToDrop,
                predictedX
            };
        }

        function analyzeRivalSituation(ai) {
            const minWallX = carHalfWidth + AI_CONFIG.arena.wallPadding;
            const maxWallX =
                worldWidth - carHalfWidth - AI_CONFIG.arena.wallPadding;
            const centerX = worldWidth / 2;
            const rivalHead = getHeadPosition(rival);
            const playerHead = getHeadPosition(player);
            const dx = player.x - rival.x;
            const absDx = Math.abs(dx);
            const toPlayerDir =
                dx === 0 ? (rival.facing || -1) : Math.sign(dx);
            const awayDir = -toPlayerDir;
            const toCenterDir =
                Math.abs(centerX - rival.x) <
                AI_CONFIG.arena.centerBiasDeadzone
                    ? awayDir
                    : Math.sign(centerX - rival.x);

            const distLeftWall = rival.x - minWallX;
            const distRightWall = maxWallX - rival.x;
            const nearLeftWall = distLeftWall < AI_CONFIG.arena.wallMargin;
            const nearRightWall = distRightWall < AI_CONFIG.arena.wallMargin;
            const nearWall = nearLeftWall || nearRightWall;
            const wallEscapeDir = nearLeftWall
                ? 1
                : nearRightWall
                    ? -1
                    : toCenterDir;
            const cornered =
                (
                    nearLeftWall &&
                    dx > 0 &&
                    absDx < AI_CONFIG.arena.cornerTrapRange
                ) ||
                (
                    nearRightWall &&
                    dx < 0 &&
                    absDx < AI_CONFIG.arena.cornerTrapRange
                );

            const playerHeightAdvantage = rival.y - player.y;
            const playerRushSpeed = player.velocityX * (-toPlayerDir);
            const rivalTowardSpeed = rival.velocityX * toPlayerDir;
            const playerLanding = !player.grounded
                ? predictPlayerLanding(player)
                : null;

            let aerialThreat = false;

            if (
                playerLanding &&
                playerHeightAdvantage >=
                    AI_CONFIG.defense.aerialThreatMinHeight &&
                playerLanding.timeToDrop <=
                    AI_CONFIG.defense.aerialThreatMaxTime &&
                Math.abs(playerLanding.predictedX - rivalHead.x) <=
                    AI_CONFIG.defense.aerialDropDangerRadius
            ) {
                aerialThreat = true;
            }

            const groundRushThreat =
                player.grounded &&
                rival.grounded &&
                (
                    (
                        absDx <= AI_CONFIG.defense.groundRushDist &&
                        playerRushSpeed >=
                            AI_CONFIG.defense.groundRushClosingSpeed &&
                        rivalTowardSpeed < 120
                    ) ||
                    (
                        absDx <= AI_CONFIG.defense.backTurnDangerDist &&
                        rival.facing !== toPlayerDir &&
                        playerRushSpeed >= AI_CONFIG.defense.backTurnRushSpeed
                    )
                );

            const roomAwayFromPlayer =
                awayDir < 0 ? distLeftWall : distRightWall;

            return {
                minWallX,
                maxWallX,
                rivalHead,
                playerHead,
                dx,
                absDx,
                toPlayerDir,
                awayDir,
                toCenterDir,
                nearWall,
                wallEscapeDir,
                cornered,
                roomAwayFromPlayer,
                playerHeightAdvantage,
                rivalTowardSpeed,
                playerLanding,
                aerialThreat,
                groundRushThreat,
                playerCamping:
                    ai.playerCampTimer >= AI_CONFIG.antiCheese.campTriggerTime,
                playerJumpSpamming:
                    ai.playerJumpSpam >= AI_CONFIG.antiCheese.jumpSpamThreshold,
                stalemate:
                    ai.stalemateTimer >=
                    AI_CONFIG.antiCheese.stalemateTriggerTime
            };
        }

        function updateRivalTrackers(ai, deltaSeconds) {
            ai.decisionTimer = Math.max(0, ai.decisionTimer - deltaSeconds);
            ai.jumpCooldown = Math.max(0, ai.jumpCooldown - deltaSeconds);
            ai.modeTimer = Math.max(0, ai.modeTimer - deltaSeconds);
            ai.directionHoldTimer = Math.max(
                0,
                ai.directionHoldTimer - deltaSeconds
            );
            ai.feintCooldownTimer = Math.max(
                0,
                ai.feintCooldownTimer - deltaSeconds
            );

            if (
                player.grounded &&
                Math.abs(player.x - ai.playerAnchorX) <=
                    AI_CONFIG.antiCheese.campMoveThreshold
            ) {
                ai.playerCampTimer += deltaSeconds;
            } else {
                ai.playerAnchorX = player.x;
                ai.playerCampTimer = Math.max(
                    0,
                    ai.playerCampTimer - deltaSeconds * 2.2
                );
            }

            if (
                ai.wasPlayerGrounded &&
                !player.grounded &&
                player.velocityY < -120
            ) {
                ai.playerJumpSpam = Math.min(
                    4,
                    ai.playerJumpSpam + AI_CONFIG.antiCheese.jumpSpamIncrement
                );
            }

            ai.playerJumpSpam = Math.max(
                0,
                ai.playerJumpSpam -
                    AI_CONFIG.antiCheese.jumpSpamDecayRate * deltaSeconds
            );
            ai.wasPlayerGrounded = player.grounded;

            const activeClash =
                Math.abs(player.x - rival.x) <
                    AI_CONFIG.antiCheese.engageResetDist &&
                (
                    !rival.grounded ||
                    !player.grounded ||
                    Math.abs(rival.velocityX - player.velocityX) > 220
                );

            if (activeClash) {
                ai.stalemateTimer = Math.max(
                    0,
                    ai.stalemateTimer - deltaSeconds * 2.5
                );
            } else {
                ai.stalemateTimer += deltaSeconds;
            }

            ai.stuckSampleTimer += deltaSeconds;

            if (ai.stuckSampleTimer >= AI_CONFIG.antiStuck.sampleInterval) {
                const moved = Math.abs(rival.x - ai.stuckSampleX);
                const tryingToMove =
                    Math.abs(ai.moveDirection) > 0.2 ||
                    rival.x <= carHalfWidth + 32 ||
                    rival.x >= worldWidth - carHalfWidth - 32;

                if (
                    rival.grounded &&
                    tryingToMove &&
                    moved < AI_CONFIG.antiStuck.minDisplacement
                ) {
                    ai.stuckTimer += ai.stuckSampleTimer;
                } else {
                    ai.stuckTimer = Math.max(
                        0,
                        ai.stuckTimer - ai.stuckSampleTimer * 1.5
                    );
                }

                ai.stuckSampleX = rival.x;
                ai.stuckSampleTimer = 0;
            }
        }

        function chooseRivalDecision(ai, situation) {
            const jitterLimit =
                AI_CONFIG.fairness.aimJitter *
                (overtime ? AI_CONFIG.overtime.aimJitterScale : 1);

            ai.aimNoise = randomBetween(-jitterLimit, jitterLimit);

            if (ai.stuckTimer >= AI_CONFIG.antiStuck.stuckTriggerTime) {
                ai.mode = "recover";
                ai.modeTimer = AI_CONFIG.antiStuck.recoverDuration;
                ai.stuckTimer = 0;
                setRivalMoveDirection(
                    ai,
                    situation.toCenterDir * AI_CONFIG.antiStuck.recoverThrottle,
                    true
                );
                ai.pendingJump = rival.grounded && ai.jumpCooldown <= 0;
                return;
            }

            if (situation.aerialThreat && rival.grounded) {
                ai.mode = "evade";
                ai.modeTimer = AI_CONFIG.defense.evadeHoldMin;

                const canPassUnder =
                    situation.playerHeightAdvantage >=
                    AI_CONFIG.defense.passUnderMinHeight;
                const dropAwayDir =
                    Math.sign(rival.x - situation.playerLanding.predictedX) ||
                    situation.toCenterDir;
                let escapeDir = dropAwayDir;

                if (
                    situation.roomAwayFromPlayer <
                    AI_CONFIG.arena.escapeRoomThreshold
                ) {
                    escapeDir = canPassUnder
                        ? situation.toCenterDir
                        : situation.wallEscapeDir;
                }

                setRivalMoveDirection(
                    ai,
                    escapeDir * AI_CONFIG.defense.evadeThrottle,
                    true
                );

                const shouldCounterJump =
                    ai.jumpCooldown <= 0 &&
                    (
                        (
                            !canPassUnder &&
                            situation.absDx < 115 &&
                            Math.random() < AI_CONFIG.defense.counterJumpChance
                        ) ||
                        (
                            situation.nearWall &&
                            !canPassUnder
                        )
                    );

                ai.pendingJump = shouldCounterJump;
                return;
            }

            if (situation.cornered) {
                ai.mode = "corner_escape";
                ai.modeTimer = AI_CONFIG.defense.cornerEscapeHoldMin;
                setRivalMoveDirection(
                    ai,
                    situation.wallEscapeDir * AI_CONFIG.defense.evadeThrottle,
                    true
                );
                ai.pendingJump =
                    rival.grounded &&
                    ai.jumpCooldown <= 0 &&
                    situation.absDx < AI_CONFIG.defense.cornerJumpRange;
                return;
            }

            if (situation.groundRushThreat) {
                if (
                    ai.jumpCooldown <= 0 &&
                    situation.absDx <= AI_CONFIG.offense.hopStrikeMaxDist
                ) {
                    ai.mode = "pounce";
                    ai.modeTimer = AI_CONFIG.offense.pounceHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.toPlayerDir *
                            AI_CONFIG.offense.pounceThrottle,
                        true
                    );
                    ai.pendingJump = true;
                } else if (!situation.nearWall) {
                    ai.mode = "evade";
                    ai.modeTimer = AI_CONFIG.defense.evadeHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.awayDir * AI_CONFIG.defense.evadeThrottle,
                        true
                    );
                    ai.pendingJump = false;
                } else {
                    ai.mode = "approach";
                    ai.modeTimer = AI_CONFIG.offense.approachHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.toPlayerDir *
                            AI_CONFIG.offense.approachThrottle,
                        true
                    );
                    ai.pendingJump = false;
                }

                return;
            }

            if (ai.modeTimer > 0) {
                return;
            }

            const pounceChance = Math.min(
                0.86,
                AI_CONFIG.offense.pounceChance +
                    (overtime ? AI_CONFIG.overtime.pounceChanceBonus : 0)
            );
            const hopStrikeChance = Math.min(
                0.78,
                AI_CONFIG.offense.hopStrikeChance +
                    (overtime ? AI_CONFIG.overtime.pounceChanceBonus * 0.7 : 0)
            );

            if (
                situation.playerJumpSpamming &&
                !player.grounded &&
                situation.absDx < 250 &&
                rival.grounded
            ) {
                ai.mode = "evade";
                ai.modeTimer = AI_CONFIG.defense.evadeHoldMin;
                const holdDir = situation.nearWall
                    ? situation.wallEscapeDir
                    : situation.awayDir;

                setRivalMoveDirection(
                    ai,
                    holdDir * AI_CONFIG.fairness.feintThrottle,
                    false
                );
                ai.pendingJump = false;
                return;
            }

            if (
                (situation.playerCamping || situation.stalemate) &&
                rival.grounded
            ) {
                if (
                    situation.absDx < AI_CONFIG.offense.pounceMinDist - 14 &&
                    !situation.nearWall &&
                    ai.feintCooldownTimer <= 0
                ) {
                    ai.mode = "feint";
                    ai.modeTimer = randomBetween(
                        AI_CONFIG.fairness.feintHoldMin,
                        AI_CONFIG.fairness.feintHoldMax
                    );
                    ai.feintCooldownTimer = AI_CONFIG.fairness.feintCooldown;
                    setRivalMoveDirection(
                        ai,
                        situation.awayDir * AI_CONFIG.fairness.feintThrottle,
                        false
                    );
                    ai.pendingJump = false;
                    return;
                }

                if (
                    ai.jumpCooldown <= 0 &&
                    situation.absDx >= AI_CONFIG.offense.hopStrikeMinDist &&
                    situation.absDx <= AI_CONFIG.offense.pounceMaxDist + 18
                ) {
                    ai.mode = "pounce";
                    ai.modeTimer = AI_CONFIG.offense.pounceHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.toPlayerDir *
                            AI_CONFIG.offense.pounceThrottle,
                        false
                    );
                    ai.pendingJump = true;
                    return;
                }
            }

            if (
                rival.grounded &&
                ai.jumpCooldown <= 0 &&
                situation.absDx >= AI_CONFIG.offense.pounceMinDist &&
                situation.absDx <= AI_CONFIG.offense.pounceMaxDist &&
                situation.rivalTowardSpeed >=
                    AI_CONFIG.offense.pounceMinSpeed &&
                (player.grounded || player.velocityY > 40) &&
                Math.random() < pounceChance
            ) {
                ai.mode = "pounce";
                ai.modeTimer = AI_CONFIG.offense.pounceHoldMin;
                setRivalMoveDirection(
                    ai,
                    situation.toPlayerDir * AI_CONFIG.offense.pounceThrottle,
                    false
                );
                ai.pendingJump = true;
                return;
            }

            if (
                rival.grounded &&
                ai.jumpCooldown <= 0 &&
                situation.absDx >= AI_CONFIG.offense.hopStrikeMinDist &&
                situation.absDx <= AI_CONFIG.offense.hopStrikeMaxDist &&
                Math.random() < hopStrikeChance
            ) {
                ai.mode = "pounce";
                ai.modeTimer = AI_CONFIG.offense.pounceHoldMin;
                setRivalMoveDirection(
                    ai,
                    situation.toPlayerDir * AI_CONFIG.offense.pounceThrottle,
                    false
                );
                ai.pendingJump = true;
                return;
            }

            if (
                rival.grounded &&
                situation.absDx < AI_CONFIG.offense.idealSpacingMin &&
                !situation.nearWall &&
                ai.feintCooldownTimer <= 0 &&
                Math.random() < AI_CONFIG.fairness.feintChance
            ) {
                ai.mode = "feint";
                ai.modeTimer = randomBetween(
                    AI_CONFIG.fairness.feintHoldMin,
                    AI_CONFIG.fairness.feintHoldMax
                );
                ai.feintCooldownTimer = AI_CONFIG.fairness.feintCooldown;
                setRivalMoveDirection(
                    ai,
                    situation.awayDir * AI_CONFIG.fairness.feintThrottle,
                    false
                );
                ai.pendingJump = false;
                return;
            }

            if (rival.grounded && situation.absDx < 80) {
                if (ai.jumpCooldown <= 0) {
                    ai.mode = "pounce";
                    ai.modeTimer = AI_CONFIG.offense.pounceHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.toPlayerDir *
                            AI_CONFIG.offense.pounceThrottle,
                        false
                    );
                    ai.pendingJump = true;
                } else if (!situation.nearWall) {
                    ai.mode = "evade";
                    ai.modeTimer = 0.2;
                    setRivalMoveDirection(
                        ai,
                        situation.awayDir * AI_CONFIG.fairness.feintThrottle,
                        false
                    );
                    ai.pendingJump = false;
                } else {
                    ai.mode = "approach";
                    ai.modeTimer = AI_CONFIG.offense.approachHoldMin;
                    setRivalMoveDirection(
                        ai,
                        situation.toCenterDir *
                            AI_CONFIG.offense.approachThrottle,
                        false
                    );
                    ai.pendingJump = false;
                }

                return;
            }

            ai.mode = "approach";
            ai.modeTimer = AI_CONFIG.offense.approachHoldMin;
            ai.pendingJump = false;

            const desiredOffset = player.x + ai.aimNoise - rival.x;

            if (
                Math.abs(desiredOffset) <= AI_CONFIG.fairness.directionDeadzone
            ) {
                setRivalMoveDirection(ai, 0, false);
            } else {
                const throttle =
                    situation.playerCamping || situation.stalemate
                        ? AI_CONFIG.offense.pounceThrottle
                        : AI_CONFIG.offense.approachThrottle;

                setRivalMoveDirection(
                    ai,
                    Math.sign(desiredOffset) * throttle,
                    false
                );
            }
        }

        function computeRivalThrottle(ai, situation) {
            if (!rival.grounded) {
                const normalizedAngle = normalizeAngle(rival.angle);

                if (
                    Math.abs(normalizedAngle) >
                        AI_CONFIG.defense.maxSafeAirTilt &&
                    Math.sign(rival.angularVelocity || normalizedAngle) ===
                        Math.sign(normalizedAngle)
                ) {
                    return (
                        -Math.sign(normalizedAngle) *
                        AI_CONFIG.defense.tiltRecoveryStrength
                    );
                }

                if (ai.mode === "pounce") {
                    const leadTime =
                        rival.velocityY > -80
                            ? AI_CONFIG.offense.pounceLeadMin
                            : AI_CONFIG.offense.pounceLeadMax;
                    const targetX = clampValue(
                        situation.playerHead.x +
                            player.velocityX * leadTime +
                            ai.aimNoise,
                        situation.minWallX,
                        situation.maxWallX
                    );
                    const errorX = targetX - rival.x;

                    if (Math.abs(errorX) <= AI_CONFIG.offense.airAimDeadzone) {
                        return 0;
                    }

                    const steerDir =
                        Math.sign(errorX) * AI_CONFIG.offense.pounceThrottle;

                    setRivalMoveDirection(ai, steerDir, false);
                    return ai.moveDirection;
                }

                return ai.moveDirection;
            }

            if (
                (rival.x <= situation.minWallX + 4 && ai.moveDirection < 0) ||
                (rival.x >= situation.maxWallX - 4 && ai.moveDirection > 0)
            ) {
                setRivalMoveDirection(
                    ai,
                    situation.wallEscapeDir * 0.85,
                    true
                );
            }

            return ai.moveDirection;
        }

        function updateRival(deltaSeconds) {
            if (!rivalAI) {
                resetRivalAI();
            }

            const ai = rivalAI;

            updateRivalTrackers(ai, deltaSeconds);

            const situation = analyzeRivalSituation(ai);
            const urgentThreat =
                situation.aerialThreat ||
                situation.cornered ||
                situation.groundRushThreat ||
                ai.stuckTimer >= AI_CONFIG.antiStuck.stuckTriggerTime;

            if (
                urgentThreat &&
                ai.mode !== "evade" &&
                ai.mode !== "corner_escape" &&
                ai.mode !== "recover"
            ) {
                ai.decisionTimer = Math.min(
                    ai.decisionTimer,
                    AI_CONFIG.timing.urgentReactionDelay
                );
            }

            if (ai.decisionTimer <= 0) {
                chooseRivalDecision(ai, situation);

                const intervalScale = overtime
                    ? AI_CONFIG.overtime.decisionIntervalScale
                    : 1;

                ai.decisionTimer =
                    randomBetween(
                        AI_CONFIG.timing.decisionIntervalMin,
                        AI_CONFIG.timing.decisionIntervalMax
                    ) * intervalScale;
            }

            const throttle = computeRivalThrottle(ai, situation);

            updateCar(rival, deltaSeconds, throttle);

            if (ai.pendingJump && rival.grounded && ai.jumpCooldown <= 0) {
                if (jump(rival)) {
                    ai.pendingJump = false;

                    const cooldownScale = overtime
                        ? AI_CONFIG.overtime.jumpCooldownScale
                        : 1;

                    ai.jumpCooldown =
                        randomBetween(
                            AI_CONFIG.timing.jumpCooldownMin,
                            AI_CONFIG.timing.jumpCooldownMax
                        ) * cooldownScale;
                }
            }
        }

        function update(deltaSeconds) {
            arenaTime += deltaSeconds;

            if (flashTimer > 0) {
                flashTimer = Math.max(
                    0,
                    flashTimer - deltaSeconds
                );
            }

            if (matchOver) {
                return;
            }

            if (!roundInProgress) {
                roundTimer -= deltaSeconds;

                if (roundTimer <= 0) {
                    resetRound();
                }

                return;
            }

            const pointerInputs = getPointerInputs();
            const movingLeft =
                isKeyDown("arrowleft", "a") ||
                pointerInputs.has("left");
            const movingRight =
                isKeyDown("arrowright", "d") ||
                pointerInputs.has("right");

            let directionInput =
                movingLeft === movingRight
                    ? 0
                    : movingLeft
                        ? -1
                        : 1;

            if (
                directionInput === 0 &&
                joystickInput.active &&
                Math.abs(joystickInput.x) > 0
            ) {
                directionInput = joystickInput.x;
            }

            updateCar(player, deltaSeconds, directionInput);
            updateRival(deltaSeconds);

            const wantsJump =
                isKeyDown("arrowup", "w", " ") ||
                pointerInputs.has("jump") ||
                (joystickInput.active && joystickInput.y <= -0.55);

            if (wantsJump && player.grounded) {
                jump(player);
            }

            resolveCarCollision();
        }

        function drawRoundedRect(x, y, width, height, radius) {
            const corner = Math.min(
                radius,
                width / 2,
                height / 2
            );

            context.beginPath();
            context.moveTo(x + corner, y);
            context.lineTo(x + width - corner, y);
            context.quadraticCurveTo(
                x + width,
                y,
                x + width,
                y + corner
            );
            context.lineTo(x + width, y + height - corner);
            context.quadraticCurveTo(
                x + width,
                y + height,
                x + width - corner,
                y + height
            );
            context.lineTo(x + corner, y + height);
            context.quadraticCurveTo(
                x,
                y + height,
                x,
                y + height - corner
            );
            context.lineTo(x, y + corner);
            context.quadraticCurveTo(
                x,
                y,
                x + corner,
                y
            );
            context.closePath();
        }

        function drawBackground() {
            const gradient = context.createLinearGradient(
                0,
                0,
                0,
                groundY
            );

            gradient.addColorStop(0, "#cce9ed");
            gradient.addColorStop(0.72, "#e8f1e8");
            gradient.addColorStop(1, "#c8d8c6");
            context.fillStyle = gradient;
            context.fillRect(0, 0, worldWidth, groundY);

            context.fillStyle = "rgba(255, 255, 255, 0.48)";
            context.beginPath();
            context.arc(690, 82, 34, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = "rgba(255, 255, 255, 0.64)";
            drawRoundedRect(92, 74, 98, 8, 4);
            context.fill();
            drawRoundedRect(114, 90, 62, 6, 3);
            context.fill();
        }

        function drawArena() {
            context.fillStyle = "#778b75";
            context.fillRect(0, groundY, worldWidth, 10);

            context.fillStyle = "#4f6258";
            context.fillRect(0, groundY + 10, worldWidth, 3);

            context.fillStyle = "#b8a37e";
            context.fillRect(
                0,
                groundY + 13,
                worldWidth,
                worldHeight - groundY - 13
            );

            context.strokeStyle = "rgba(84, 93, 77, 0.18)";
            context.lineWidth = 2;

            for (let x = 26; x < worldWidth; x += 76) {
                context.beginPath();
                context.moveTo(x, groundY + 30);
                context.lineTo(x + 27, groundY + 30);
                context.stroke();
            }

            context.fillStyle = "rgba(255, 255, 255, 0.28)";
            context.fillRect(worldWidth / 2 - 1, groundY + 13, 2, 50);

            context.fillStyle = "#718777";
            context.fillRect(0, 300, 12, 102);
            context.fillRect(worldWidth - 12, 300, 12, 102);
        }

        function drawWheel(x, y, radius) {
            context.fillStyle = "#26343a";
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fill();

            context.fillStyle = "#aab8b5";
            context.beginPath();
            context.arc(x, y, radius * 0.47, 0, Math.PI * 2);
            context.fill();

            context.strokeStyle = "rgba(38, 52, 58, 0.56)";
            context.lineWidth = 1.5;
            context.beginPath();
            context.moveTo(x - radius * 0.32, y);
            context.lineTo(x + radius * 0.32, y);
            context.moveTo(x, y - radius * 0.32);
            context.lineTo(x, y + radius * 0.32);
            context.stroke();
        }

        function drawCar(car) {
            const colors = palette[car.team];
            const wheelRadius = 12;
            const facing = car.facing;

            context.save();
            context.translate(car.x, car.y);
            context.rotate(car.angle);

            context.fillStyle = "rgba(40, 54, 54, 0.13)";
            context.beginPath();
            context.ellipse(
                0,
                carHalfHeight + 13,
                carWidth * 0.46,
                6,
                0,
                0,
                Math.PI * 2
            );
            context.fill();

            drawWheel(-carWidth * 0.29, carHalfHeight - 1, wheelRadius);
            drawWheel(carWidth * 0.29, carHalfHeight - 1, wheelRadius);

            context.fillStyle = colors.dark;
            drawRoundedRect(
                -carWidth * 0.51,
                -carHeight * 0.18,
                carWidth * 1.02,
                carHeight * 0.63,
                12
            );
            context.fill();

            context.fillStyle = colors.body;
            context.beginPath();
            context.moveTo(-carWidth * 0.5, 4);
            context.lineTo(-carWidth * 0.42, -carHeight * 0.2);
            context.lineTo(-carWidth * 0.2, -carHeight * 0.23);
            context.lineTo(-carWidth * 0.04, -carHeight * 0.76);
            context.lineTo(carWidth * 0.26, -carHeight * 0.76);
            context.lineTo(carWidth * 0.43, -carHeight * 0.19);
            context.lineTo(carWidth * 0.5, -carHeight * 0.08);
            context.lineTo(carWidth * 0.48, carHeight * 0.22);
            context.lineTo(-carWidth * 0.43, carHeight * 0.22);
            context.closePath();
            context.fill();

            context.fillStyle = colors.light;
            context.beginPath();
            context.moveTo(-carWidth * 0.11, -carHeight * 0.68);
            context.lineTo(carWidth * 0.2, -carHeight * 0.68);
            context.lineTo(carWidth * 0.32, -carHeight * 0.25);
            context.lineTo(-carWidth * 0.23, -carHeight * 0.25);
            context.closePath();
            context.fill();

            context.fillStyle = colors.glass;
            context.beginPath();
            context.moveTo(-carWidth * 0.08, -carHeight * 0.61);
            context.lineTo(carWidth * 0.16, -carHeight * 0.61);
            context.lineTo(carWidth * 0.26, -carHeight * 0.32);
            context.lineTo(-carWidth * 0.18, -carHeight * 0.32);
            context.closePath();
            context.fill();

            context.fillStyle = "#f3d1a3";
            context.beginPath();
            context.arc(
                facing > 0 ? 2 : -2,
                -carHeight * 0.47,
                7,
                0,
                Math.PI * 2
            );
            context.fill();

            context.fillStyle = "#53606a";
            context.beginPath();
            context.arc(
                facing > 0 ? 4 : -4,
                -carHeight * 0.5,
                7,
                Math.PI,
                Math.PI * 2
            );
            context.fill();

            context.fillStyle = facing > 0 ? "#fff1b8" : "#ff8d7e";
            drawRoundedRect(
                facing * (carWidth * 0.4 - 4) - 2,
                -1,
                6,
                8,
                2
            );
            context.fill();

            context.restore();
        }

        function drawImpact() {
            if (!lastImpact || flashTimer <= 0) {
                return;
            }

            context.save();
            context.globalAlpha = flashTimer / 0.24;
            context.strokeStyle = "#fff7d1";
            context.lineWidth = 4;

            for (let index = 0; index < 8; index++) {
                const angle =
                    (Math.PI * 2 * index) / 8 + arenaTime;
                const innerRadius = 9;
                const outerRadius = 24;

                context.beginPath();
                context.moveTo(
                    lastImpact.x + Math.cos(angle) * innerRadius,
                    lastImpact.y + Math.sin(angle) * innerRadius
                );
                context.lineTo(
                    lastImpact.x + Math.cos(angle) * outerRadius,
                    lastImpact.y + Math.sin(angle) * outerRadius
                );
                context.stroke();
            }

            context.restore();
        }

        function drawOverlay(title, subtitle) {
            context.fillStyle = "rgba(24, 37, 42, 0.62)";
            context.fillRect(0, 0, worldWidth, worldHeight);

            context.fillStyle = "rgba(255, 255, 255, 0.94)";
            drawRoundedRect(
                184,
                164,
                worldWidth - 368,
                138,
                22
            );
            context.fill();

            context.textAlign = "center";
            context.textBaseline = "middle";
            context.fillStyle = "#243b40";
            context.font =
                "700 30px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(
                title,
                worldWidth / 2,
                212
            );

            context.fillStyle = "#587075";
            context.font =
                "500 16px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText(
                subtitle,
                worldWidth / 2,
                254
            );
        }

        function draw() {
            drawBackground();
            drawArena();

            context.fillStyle = "rgba(255, 255, 255, 0.48)";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.font =
                "600 13px -apple-system, BlinkMacSystemFont, sans-serif";
            context.fillText("ARENA", worldWidth / 2, 58);

            drawCar(player);
            drawCar(rival);
            drawImpact();

            if (paused) {
                drawOverlay(
                    "已暫停",
                    "使用平台暫停按鈕繼續"
                );
            } else if (matchOver) {
                drawOverlay(
                    playerWins > rivalWins
                        ? "你贏得比賽！"
                        : "比賽結束",
                    `${playerWins} : ${rivalWins}　按平台「重新開始」再來一場`
                );
            } else if (!roundInProgress) {
                drawOverlay(
                    overtime ? "加賽（突然死亡）" : "下一回合",
                    overtime
                        ? `${playerWins} : ${rivalWins}　先命中對手頭部者獲勝`
                        : `${playerWins} : ${rivalWins}`
                );
            }
        }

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

            if (!matchOver && !destroyed && !paused) {
                animationFrameId =
                    window.requestAnimationFrame(animationLoop);
            } else {
                animationFrameId = null;
            }
        }

        function startAnimation() {
            if (
                animationFrameId !== null ||
                destroyed ||
                paused ||
                matchOver
            ) {
                return;
            }

            previousFrameTime = null;
            animationFrameId =
                window.requestAnimationFrame(animationLoop);
        }

        function stopAnimation() {
            if (animationFrameId !== null) {
                window.cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
            }
        }

        function handleKeyDown(event) {
            const key = event.key.toLowerCase();
            const controlKeys = [
                "arrowleft",
                "arrowright",
                "arrowup",
                "a",
                "d",
                "w",
                " "
            ];

            if (
                !controlKeys.includes(key) ||
                destroyed ||
                paused ||
                matchOver
            ) {
                return;
            }

            event.preventDefault();

            if (key === "arrowup" || key === "w" || key === " ") {
                if (!event.repeat) {
                    if (jump(player)) {
                        api.reportValidAction?.();
                    } else if (roundInProgress) {
                        api.reportInvalidAction?.();
                    }
                }
            } else {
                pressedKeys.add(key);

                if (!event.repeat && roundInProgress) {
                    api.reportValidAction?.();
                }
            }

            startAnimation();
        }

        function handleKeyUp(event) {
            pressedKeys.delete(event.key.toLowerCase());
        }

        function handlePointerDown(event) {
            if (destroyed || paused || matchOver) {
                return;
            }

            event.preventDefault();
            canvas.focus();

            if (event.pointerType === "touch") {
                wrapper.classList.add("is-touch");
            }

            if (event.button === 0) {
                if (jump(player)) {
                    api.reportValidAction?.();
                }
            }

            startAnimation();
        }

        function handleWindowBlur() {
            clearInputs();
        }

        function togglePause() {
            if (destroyed || matchOver) {
                return;
            }

            paused = !paused;

            if (paused) {
                clearInputs();
                resetRivalAI({
                    openingDelay: AI_CONFIG.timing.resumeGrace
                });
                stopAnimation();
                statusElement.textContent = "已暫停";
            } else {
                clearInputs();
                resetRivalAI({
                    openingDelay: AI_CONFIG.timing.resumeGrace
                });
                statusElement.textContent = overtime
                    ? "加賽進行中！先命中對手頭部者獲勝。"
                    : "跳躍或衝撞對手駕駛頭部即可得分！";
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
            clearInputs();
            resetRivalAI();
            joystick.destroy();

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
            document.removeEventListener(
                "keyup",
                handleKeyUp
            );
            window.removeEventListener(
                "blur",
                handleWindowBlur
            );
            canvas.removeEventListener(
                "pointerdown",
                handlePointerDown
            );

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
        canvas.addEventListener("pointerdown", handlePointerDown);

        resetRivalAI({
            openingDelay: AI_CONFIG.timing.roundOpeningDelay
        });
        updateHud();
        api.updateScore(0);
        statusElement.textContent =
            "跳躍或衝撞對手駕駛頭部即可得分！";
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
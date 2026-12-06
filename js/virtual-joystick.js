/**
 * Honeycat Arcade
 * Shared Analog Virtual Joystick Component
 *
 * 平台可選用的共用類比虛擬搖桿元件（優先支援觸控與觸控筆裝置，不要求桌面滑鼠輸入）。
 * 各遊戲可視玩法需要選擇性掛載，平台核心不強制所有遊戲使用。
 *
 * 使用方式：
 * const joystick = window.MiniArcadeVirtualJoystick.create({
 *     container: controlsElement, // 可選：若省略，可自行掛載 joystick.element
 *     label: "移動搖桿",           // 可選：aria-label
 *     className: "my-joystick",   // 可選：附加於根元素的客製化 class
 *     deadzone: 0.15,             // 可選：死區比例（0 ~ 0.95，預設 0.15）
 *     maxRadius: null,            // 可選：最大拖曳半徑（px），省略時依 DOM 尺寸自動計算
 *     hints: {                    // 可選：四向提示符號，傳 false 可隱藏
 *         up: "↑",
 *         down: "↓",
 *         left: "←",
 *         right: "→"
 *     },
 *     enabled: true,              // 可選：初始啟用狀態（預設 true）
 *     allowedPointerTypes: ["touch", "pen"], // 可選：允許的 PointerEvent 類型
 *     onStart(state, details) {}, // 可選：開始拖曳時觸發
 *     onChange(state) {},         // 可選：狀態改變（拖曳、放開、取消、重置）時觸發
 *     onEnd(state) {}             // 可選：放開、取消或重置回中立狀態時觸發
 * });
 *
 * 輸出狀態格式（state）：
 * {
 *     x: -1 ~ 1,         // 水平分量（右為正、左為負；死區或未啟用時為 0）
 *     y: -1 ~ 1,         // 垂直分量（下為正、上為負；死區或未啟用時為 0）
 *     angle: number,     // 弧度（Math.atan2(y, x)；中立或死區內為 0）
 *     magnitude: 0 ~ 1,  // 偏移強度（死區外線性歸一化至 0 ~ 1）
 *     active: boolean    // 是否正在觸控拖曳中
 * }
 *
 * 生命週期方法：
 * - joystick.element           // 搖桿根節點 HTMLElement
 * - joystick.getState()        // 取得目前狀態副本
 * - joystick.isEnabled()       // 取得目前是否啟用
 * - joystick.setEnabled(bool)  // 啟用或停用（停用時會自動 reset 並歸零輸入）
 * - joystick.reset()           // 立即取消追蹤、視覺回正並歸零輸出
 * - joystick.destroy()         // 重置、移除所有事件監聽器並從 DOM 卸載
 */

window.MiniArcadeVirtualJoystick = (() => {
    const DEFAULT_DEADZONE = 0.15;
    const DEFAULT_POINTER_TYPES = ["touch", "pen"];
    const DEFAULT_HINTS = {
        up: "↑",
        down: "↓",
        left: "←",
        right: "→"
    };
    const HINT_DIRECTIONS = ["up", "down", "left", "right"];

    function createNeutralState() {
        return {
            x: 0,
            y: 0,
            angle: 0,
            magnitude: 0,
            active: false
        };
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function normalizeZero(value) {
        return value === 0 ? 0 : value;
    }

    function isSameState(first, second) {
        return (
            first.x === second.x &&
            first.y === second.y &&
            first.angle === second.angle &&
            first.magnitude === second.magnitude &&
            first.active === second.active
        );
    }

    function findTouchById(touchList, touchId) {
        if (!touchList || touchId === null) {
            return null;
        }

        for (let index = 0; index < touchList.length; index++) {
            if (touchList[index].identifier === touchId) {
                return touchList[index];
            }
        }

        return null;
    }

    function create(options = {}) {
        const container =
            options.container instanceof HTMLElement
                ? options.container
                : null;
        const label =
            typeof options.label === "string" && options.label.trim()
                ? options.label.trim()
                : "虛擬搖桿";
        const extraClassName =
            typeof options.className === "string"
                ? options.className.trim()
                : "";
        const deadzone =
            typeof options.deadzone === "number" &&
            Number.isFinite(options.deadzone)
                ? clamp(options.deadzone, 0, 0.95)
                : DEFAULT_DEADZONE;
        const configuredMaxRadius =
            typeof options.maxRadius === "number" &&
            Number.isFinite(options.maxRadius) &&
            options.maxRadius > 0
                ? options.maxRadius
                : null;
        const allowedPointerTypes =
            Array.isArray(options.allowedPointerTypes) &&
            options.allowedPointerTypes.length > 0
                ? options.allowedPointerTypes.map(type =>
                    String(type).toLowerCase()
                )
                : DEFAULT_POINTER_TYPES;
        const hintsOption =
            options.hints === undefined ? DEFAULT_HINTS : options.hints;
        const onStart =
            typeof options.onStart === "function" ? options.onStart : null;
        const onChange =
            typeof options.onChange === "function" ? options.onChange : null;
        const onEnd =
            typeof options.onEnd === "function" ? options.onEnd : null;

        const root = document.createElement("div");
        const base = document.createElement("div");
        const knob = document.createElement("div");

        root.className = extraClassName
            ? `virtual-joystick ${extraClassName}`
            : "virtual-joystick";
        root.setAttribute("role", "group");
        root.setAttribute("aria-label", label);

        base.className = "virtual-joystick-base";
        knob.className = "virtual-joystick-knob";
        knob.setAttribute("aria-hidden", "true");

        if (hintsOption && typeof hintsOption === "object") {
            HINT_DIRECTIONS.forEach(direction => {
                const symbol = hintsOption[direction];

                if (typeof symbol !== "string" || !symbol) {
                    return;
                }

                const hint = document.createElement("span");
                hint.className = `virtual-joystick-hint is-${direction}`;
                hint.textContent = symbol;
                hint.setAttribute("aria-hidden", "true");
                base.appendChild(hint);
            });
        }

        base.appendChild(knob);
        root.appendChild(base);

        const supportsPointerEvents =
            typeof window !== "undefined" && "PointerEvent" in window;

        let state = createNeutralState();
        let activePointerId = null;
        let activeTouchId = null;
        let enabled = options.enabled !== false;
        let destroyed = false;
        let windowPointerListenersAttached = false;
        let windowTouchListenersAttached = false;
        let lastHandledMoveEvent = null;

        function applyEnabledState() {
            const disabled = destroyed || !enabled;

            root.classList.toggle("is-disabled", disabled);
            base.setAttribute("aria-disabled", String(disabled));
        }

        function isSupportedPointerEvent(event) {
            const pointerType = String(event.pointerType || "").toLowerCase();

            return allowedPointerTypes.includes(pointerType);
        }

        function resolveMaxRadius(rect) {
            if (configuredMaxRadius !== null) {
                return configuredMaxRadius;
            }

            const baseSize = Math.min(rect.width, rect.height);
            const knobSize =
                Math.max(knob.offsetWidth, knob.offsetHeight) || 44;

            if (!Number.isFinite(baseSize) || baseSize <= 0) {
                return 26;
            }

            return Math.max(16, (baseSize - knobSize) / 2);
        }

        function emitState(nextState, meta = {}) {
            const changed = !isSameState(state, nextState);

            state = nextState;

            if (meta.isStart && onStart) {
                onStart(
                    { ...state },
                    { pointerType: meta.pointerType || null }
                );
            }

            if ((changed || meta.isStart || meta.isEnd) && onChange) {
                onChange({ ...state });
            }

            if (meta.isEnd && onEnd) {
                onEnd({ ...state });
            }
        }

        function updateFromClientPoint(clientX, clientY, meta = {}) {
            const rect = base.getBoundingClientRect();
            const maxRadius = resolveMaxRadius(rect);
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            let dx = clientX - centerX;
            let dy = clientY - centerY;
            const rawDistance = Math.hypot(dx, dy);

            if (rawDistance > maxRadius && rawDistance > 0) {
                const scale = maxRadius / rawDistance;
                dx *= scale;
                dy *= scale;
            }

            knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

            const clampedDistance = Math.min(rawDistance, maxRadius);
            const rawMagnitude =
                maxRadius > 0
                    ? clamp(clampedDistance / maxRadius, 0, 1)
                    : 0;

            if (rawMagnitude <= deadzone || deadzone >= 1) {
                emitState(
                    {
                        x: 0,
                        y: 0,
                        angle: 0,
                        magnitude: 0,
                        active: true
                    },
                    meta
                );
                return;
            }

            const angle = normalizeZero(Math.atan2(dy, dx));
            const scaledMagnitude =
                deadzone > 0
                    ? (rawMagnitude - deadzone) / (1 - deadzone)
                    : rawMagnitude;
            const magnitude = normalizeZero(clamp(scaledMagnitude, 0, 1));
            const unitX = clampedDistance > 0 ? dx / clampedDistance : 0;
            const unitY = clampedDistance > 0 ? dy / clampedDistance : 0;
            const x = normalizeZero(clamp(unitX * magnitude, -1, 1));
            const y = normalizeZero(clamp(unitY * magnitude, -1, 1));

            emitState(
                {
                    x,
                    y,
                    angle,
                    magnitude,
                    active: true
                },
                meta
            );
        }

        function attachWindowPointerListeners() {
            if (windowPointerListenersAttached) {
                return;
            }

            windowPointerListenersAttached = true;
            window.addEventListener("pointermove", handlePointerMove, {
                passive: false
            });
            window.addEventListener("pointerup", handlePointerEnd);
            window.addEventListener("pointercancel", handlePointerEnd);
        }

        function detachWindowPointerListeners() {
            if (!windowPointerListenersAttached) {
                return;
            }

            windowPointerListenersAttached = false;
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerEnd);
            window.removeEventListener("pointercancel", handlePointerEnd);
        }

        function attachWindowTouchListeners() {
            if (windowTouchListenersAttached) {
                return;
            }

            windowTouchListenersAttached = true;
            window.addEventListener("touchmove", handleTouchMove, {
                passive: false
            });
            window.addEventListener("touchend", handleTouchEnd);
            window.addEventListener("touchcancel", handleTouchEnd);
        }

        function detachWindowTouchListeners() {
            if (!windowTouchListenersAttached) {
                return;
            }

            windowTouchListenersAttached = false;
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("touchend", handleTouchEnd);
            window.removeEventListener("touchcancel", handleTouchEnd);
        }

        function reset() {
            const wasActive =
                state.active ||
                state.x !== 0 ||
                state.y !== 0 ||
                state.magnitude !== 0;

            if (
                activePointerId !== null &&
                typeof base.hasPointerCapture === "function" &&
                base.hasPointerCapture(activePointerId)
            ) {
                try {
                    base.releasePointerCapture(activePointerId);
                } catch {
                    // 指標可能已失效，忽略釋放例外。
                }
            }

            activePointerId = null;
            activeTouchId = null;
            lastHandledMoveEvent = null;
            detachWindowPointerListeners();
            detachWindowTouchListeners();
            base.classList.remove("is-active");
            knob.style.transform = "translate3d(0px, 0px, 0px)";

            if (wasActive) {
                emitState(createNeutralState(), { isEnd: true });
            } else {
                state = createNeutralState();
            }
        }

        function handlePointerDown(event) {
            if (destroyed || !enabled) {
                return;
            }

            if (activePointerId !== null) {
                return;
            }

            if (!isSupportedPointerEvent(event)) {
                return;
            }

            if (
                event.button !== undefined &&
                event.button !== 0 &&
                event.button !== -1
            ) {
                return;
            }

            event.preventDefault();

            activePointerId = event.pointerId;
            base.classList.add("is-active");
            attachWindowPointerListeners();

            try {
                base.setPointerCapture(event.pointerId);
            } catch {
                // 合成事件或不支援捕獲的環境改由 window 監聽器維持追蹤。
            }

            updateFromClientPoint(event.clientX, event.clientY, {
                isStart: true,
                pointerType: event.pointerType
            });
        }

        function handlePointerMove(event) {
            if (event === lastHandledMoveEvent) {
                return;
            }

            if (activePointerId === null || event.pointerId !== activePointerId) {
                return;
            }

            lastHandledMoveEvent = event;
            event.preventDefault();

            if (destroyed || !enabled) {
                reset();
                return;
            }

            updateFromClientPoint(event.clientX, event.clientY);
        }

        function handlePointerEnd(event) {
            if (activePointerId === null || event.pointerId !== activePointerId) {
                return;
            }

            reset();
        }

        function handleTouchStart(event) {
            if (destroyed || !enabled || activeTouchId !== null) {
                return;
            }

            const touch = event.changedTouches && event.changedTouches[0];

            if (!touch) {
                return;
            }

            event.preventDefault();

            activeTouchId = touch.identifier;
            base.classList.add("is-active");
            attachWindowTouchListeners();
            updateFromClientPoint(touch.clientX, touch.clientY, {
                isStart: true,
                pointerType: "touch"
            });
        }

        function handleTouchMove(event) {
            if (event === lastHandledMoveEvent) {
                return;
            }

            const touch = findTouchById(event.changedTouches, activeTouchId);

            if (!touch) {
                return;
            }

            lastHandledMoveEvent = event;
            event.preventDefault();

            if (destroyed || !enabled) {
                reset();
                return;
            }

            updateFromClientPoint(touch.clientX, touch.clientY);
        }

        function handleTouchEnd(event) {
            const touch = findTouchById(event.changedTouches, activeTouchId);

            if (!touch) {
                return;
            }

            reset();
        }

        function handleContextMenu(event) {
            event.preventDefault();
        }

        function handleWindowBlur() {
            reset();
        }

        function handleVisibilityChange() {
            if (document.hidden) {
                reset();
            }
        }

        function setEnabled(nextEnabled) {
            if (destroyed) {
                return;
            }

            enabled = Boolean(nextEnabled);
            applyEnabledState();

            if (!enabled) {
                reset();
            }
        }

        function isEnabled() {
            return !destroyed && enabled;
        }

        function getState() {
            return { ...state };
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            enabled = false;
            reset();
            applyEnabledState();

            if (supportsPointerEvents) {
                base.removeEventListener("pointerdown", handlePointerDown);
                base.removeEventListener("pointermove", handlePointerMove);
                base.removeEventListener("pointerup", handlePointerEnd);
                base.removeEventListener("pointercancel", handlePointerEnd);
                base.removeEventListener(
                    "lostpointercapture",
                    handlePointerEnd
                );
            } else {
                base.removeEventListener("touchstart", handleTouchStart);
                base.removeEventListener("touchmove", handleTouchMove);
                base.removeEventListener("touchend", handleTouchEnd);
                base.removeEventListener("touchcancel", handleTouchEnd);
            }

            base.removeEventListener("contextmenu", handleContextMenu);
            window.removeEventListener("blur", handleWindowBlur);
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            if (root.parentNode) {
                root.parentNode.removeChild(root);
            }
        }

        if (supportsPointerEvents) {
            base.addEventListener("pointerdown", handlePointerDown, {
                passive: false
            });
            base.addEventListener("pointermove", handlePointerMove, {
                passive: false
            });
            base.addEventListener("pointerup", handlePointerEnd);
            base.addEventListener("pointercancel", handlePointerEnd);
            base.addEventListener("lostpointercapture", handlePointerEnd);
        } else {
            base.addEventListener("touchstart", handleTouchStart, {
                passive: false
            });
            base.addEventListener("touchmove", handleTouchMove, {
                passive: false
            });
            base.addEventListener("touchend", handleTouchEnd);
            base.addEventListener("touchcancel", handleTouchEnd);
        }

        base.addEventListener("contextmenu", handleContextMenu);
        window.addEventListener("blur", handleWindowBlur);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        applyEnabledState();

        if (container) {
            container.appendChild(root);
        }

        return {
            element: root,
            getState,
            isEnabled,
            setEnabled,
            reset,
            destroy
        };
    }

    return {
        create
    };
})();

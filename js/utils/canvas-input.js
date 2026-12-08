/**
 * Honeycat Arcade
 * Shared Canvas, Touch Input & Game Loop Utilities
 *
 * 暴露為 `window.MiniArcadeUtils`（亦可由遊戲 `launch(container, api)` 中的 `api.utils` 取得）。
 * 所有會建立事件監聽器、DOM 節點或動畫迴圈的工具皆提供可重複安全呼叫的 `destroy()` 清理方法。
 *
 * 範例：
 * 1. HiDPI Canvas：
 *    const canvasSetup = api.utils.setupHiDPICanvas(canvas, 400, 300, { maxDpr: 2 });
 *    canvasSetup.ctx.clearRect(0, 0, canvasSetup.width, canvasSetup.height);
 *    canvasSetup.resize(480, 360);
 *
 * 2. 四方向滑動手勢偵測：
 *    const swipe = api.utils.createSwipeDetector(boardEl, {
 *        onSwipe(direction, details) { ... }
 *    }, { threshold: 28 });
 *    // 遊戲結束或 destroy 時：
 *    swipe.destroy();
 *
 * 3. 共用虛擬方向鍵（D-pad）：
 *    const dpad = api.utils.createVirtualDpad(controlsContainer, {
 *        onDirectionChange(direction) { ... },
 *        onPress(direction, meta) { ... },
 *        onRelease(direction) { ... }
 *    }, { repeat: true, repeatDelay: 220, repeatInterval: 95 });
 *    // 遊戲結束或 destroy 時：
 *    dpad.destroy();
 *
 * 4. 上限化 delta-time 遊戲迴圈：
 *    const loop = api.utils.createGameLoop((dtMs, info) => {
 *        update(info.dtSeconds);
 *        render();
 *    }, { maxDeltaMs: 50 });
 *    loop.start();
 *    // 遊戲結束或 destroy 時：
 *    loop.destroy();
 *
 * 5. 柔霧動態浮現搖桿（Floating Soft Minimal Joystick）：
 *    const joystick = api.utils.createFloatingJoystick(touchArea, {
 *        feel: "silky",          // "silky" | "crisp" | "weighted"
 *        idleMode: "peek",       // "peek" | "hidden"
 *        dynamicFollow: false,   // true 時超界拖曳會牽引底座跟隨
 *        onStart(vec) {},
 *        onChange(vec) { ... }, // vec = { x, y, magnitude, angle, active }
 *        onEnd(vec) {}
 *    });
 *    // 遊戲循環中亦可直接輪詢：const vec = joystick.getVector();
 *    // 動態調整手感：joystick.setOptions({ feel: "crisp", idleMode: "hidden" });
 *    // 遊戲結束或 destroy 時：
 *    joystick.destroy();
 */

window.MiniArcadeUtils = (() => {
    const DIRECTIONS = ["up", "down", "left", "right"];
    const DEFAULT_SWIPE_THRESHOLD = 30;
    const DEFAULT_MAX_DELTA_MS = 50;
    const DEFAULT_REPEAT_DELAY_MS = 220;
    const DEFAULT_REPEAT_INTERVAL_MS = 100;

    const DEFAULT_DPAD_LABELS = {
        up: "▲",
        down: "▼",
        left: "◀",
        right: "▶"
    };

    const DEFAULT_DPAD_ARIA_LABELS = {
        up: "上",
        down: "下",
        left: "左",
        right: "右"
    };

    function supportsPointerEvents() {
        return typeof window !== "undefined" && "PointerEvent" in window;
    }

    function normalizeAllowedPointerTypes(value) {
        if (!Array.isArray(value) || value.length === 0) {
            return null;
        }

        return value.map(type => String(type).toLowerCase());
    }

    function isPointerAllowed(event, allowedPointerTypes) {
        if (!allowedPointerTypes) {
            return true;
        }

        const pointerType = String(event.pointerType || "").toLowerCase();
        return allowedPointerTypes.includes(pointerType);
    }

    function isPrimaryButton(event) {
        return (
            event.button === undefined ||
            event.button === 0 ||
            event.button === -1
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

    function resolveDevicePixelRatio(options) {
        const rawDpr =
            typeof options.dpr === "number" &&
            Number.isFinite(options.dpr) &&
            options.dpr > 0
                ? options.dpr
                : (typeof window !== "undefined" &&
                      typeof window.devicePixelRatio === "number" &&
                      Number.isFinite(window.devicePixelRatio) &&
                      window.devicePixelRatio > 0
                      ? window.devicePixelRatio
                      : 1);

        if (
            typeof options.maxDpr === "number" &&
            Number.isFinite(options.maxDpr) &&
            options.maxDpr > 0
        ) {
            return Math.min(rawDpr, options.maxDpr);
        }

        return rawDpr;
    }

    /**
     * 依裝置像素比（devicePixelRatio）設定 HiDPI Canvas 解析度、CSS 邏輯尺寸與繪圖縮放矩陣。
     *
     * @param {HTMLCanvasElement} canvas - 目標 `<canvas>` 元素。
     * @param {number} width - 畫布邏輯寬度（CSS px，須大於 0）。
     * @param {number} height - 畫布邏輯高度（CSS px，須大於 0）。
     * @param {Object} [options] - 選用設定。
     * @param {number} [options.dpr] - 手動指定像素比，省略時使用 `window.devicePixelRatio`。
     * @param {number} [options.maxDpr] - 像素比上限（例如 `2` 或 `3`），避免超高解析度過度耗能。
     * @param {boolean} [options.setCssSize=true] - 是否同步設定 `canvas.style.width` 與 `canvas.style.height`。
     * @param {CanvasRenderingContext2DSettings} [options.contextAttributes] - 傳給 `getContext("2d", ...)` 的設定。
     * @returns {{
     *   ctx: CanvasRenderingContext2D,
     *   dpr: number,
     *   width: number,
     *   height: number,
     *   resize: (nextWidth?: number, nextHeight?: number, nextOptions?: Object) => {
     *     ctx: CanvasRenderingContext2D,
     *     dpr: number,
     *     width: number,
     *     height: number
     *   }
     * }}
     */
    function setupHiDPICanvas(canvas, width, height, options = {}) {
        if (!(canvas instanceof HTMLCanvasElement)) {
            throw new TypeError(
                "MiniArcadeUtils.setupHiDPICanvas: canvas 必須為 HTMLCanvasElement。"
            );
        }

        const safeOptions = options && typeof options === "object" ? options : {};
        const ctx = canvas.getContext("2d", safeOptions.contextAttributes);

        if (!ctx) {
            throw new Error(
                "MiniArcadeUtils.setupHiDPICanvas: 無法取得 2D 繪圖環境。"
            );
        }

        const result = {
            ctx,
            dpr: 1,
            width: 0,
            height: 0,
            resize: null
        };

        function applySize(targetWidth, targetHeight, overrideOptions) {
            const mergedOptions =
                overrideOptions && typeof overrideOptions === "object"
                    ? { ...safeOptions, ...overrideOptions }
                    : safeOptions;

            const logicalWidth =
                typeof targetWidth === "number" &&
                Number.isFinite(targetWidth) &&
                targetWidth > 0
                    ? targetWidth
                    : result.width;

            const logicalHeight =
                typeof targetHeight === "number" &&
                Number.isFinite(targetHeight) &&
                targetHeight > 0
                    ? targetHeight
                    : result.height;

            if (
                !Number.isFinite(logicalWidth) ||
                logicalWidth <= 0 ||
                !Number.isFinite(logicalHeight) ||
                logicalHeight <= 0
            ) {
                throw new RangeError(
                    "MiniArcadeUtils.setupHiDPICanvas: width 與 height 必須為大於 0 的有限數值。"
                );
            }

            const dpr = resolveDevicePixelRatio(mergedOptions);
            const pixelWidth = Math.max(1, Math.round(logicalWidth * dpr));
            const pixelHeight = Math.max(1, Math.round(logicalHeight * dpr));

            canvas.width = pixelWidth;
            canvas.height = pixelHeight;

            if (mergedOptions.setCssSize !== false) {
                canvas.style.width = `${logicalWidth}px`;
                canvas.style.height = `${logicalHeight}px`;
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            result.dpr = dpr;
            result.width = logicalWidth;
            result.height = logicalHeight;

            return {
                ctx,
                dpr,
                width: logicalWidth,
                height: logicalHeight
            };
        }

        result.resize = function resize(nextWidth, nextHeight, nextOptions) {
            return applySize(nextWidth, nextHeight, nextOptions);
        };

        applySize(width, height, safeOptions);

        return result;
    }

    /**
     * 在指定元素上建立四方向（`up` / `down` / `left` / `right`）Pointer / Touch 滑動偵測器。
     *
     * @param {HTMLElement} element - 要監聽滑動手勢的目標元素。
     * @param {Function|Object} [callbacks] - 回呼函式 `(direction, details) => void` 或設定物件。
     * @param {Function} [callbacks.onSwipe] - 任意方向滑動完成時觸發 `(direction, details)`。
     * @param {Function} [callbacks.onUp] - 向上滑動時觸發 `(details)`（亦支援簡寫 `up`）。
     * @param {Function} [callbacks.onDown] - 向下滑動時觸發 `(details)`（亦支援簡寫 `down`）。
     * @param {Function} [callbacks.onLeft] - 向左滑動時觸發 `(details)`（亦支援簡寫 `left`）。
     * @param {Function} [callbacks.onRight] - 向右滑動時觸發 `(details)`（亦支援簡寫 `right`）。
     * @param {Object} [options] - 選用設定。
     * @param {number} [options.threshold=30] - 觸發滑動的最小移動距離（px）。
     * @param {number} [options.maxDuration=0] - 允許的最大滑動時間（ms）；`0` 或未設定代表不限時間。
     * @param {boolean} [options.triggerOnMove=false] - 設為 `true` 時於移動超過閾值當下即刻觸發，無須等放開。
     * @param {boolean} [options.preventDefault=true] - 追蹤手勢過程中是否呼叫 `preventDefault()` 避免捲動。
     * @param {string[]} [options.allowedPointerTypes] - 允許的 `pointerType` 清單（例如 `["touch", "pen"]`）；省略時支援所有指標類型。
     * @returns {{ destroy: () => void, reset: () => void }}
     */
    function createSwipeDetector(element, callbacks = {}, options = {}) {
        if (!(element instanceof HTMLElement)) {
            throw new TypeError(
                "MiniArcadeUtils.createSwipeDetector: element 必須為 HTMLElement。"
            );
        }

        const callbackMap =
            typeof callbacks === "function"
                ? { onSwipe: callbacks }
                : callbacks && typeof callbacks === "object"
                    ? callbacks
                    : {};
        const safeOptions = options && typeof options === "object" ? options : {};

        const threshold =
            typeof safeOptions.threshold === "number" &&
            Number.isFinite(safeOptions.threshold) &&
            safeOptions.threshold > 0
                ? safeOptions.threshold
                : DEFAULT_SWIPE_THRESHOLD;

        const maxDuration =
            typeof safeOptions.maxDuration === "number" &&
            Number.isFinite(safeOptions.maxDuration) &&
            safeOptions.maxDuration > 0
                ? safeOptions.maxDuration
                : 0;

        const triggerOnMove = Boolean(safeOptions.triggerOnMove);
        const shouldPreventDefault = safeOptions.preventDefault !== false;
        const allowedPointerTypes = normalizeAllowedPointerTypes(
            safeOptions.allowedPointerTypes
        );
        const usePointer = supportsPointerEvents();

        let destroyed = false;
        let activePointerId = null;
        let activeTouchId = null;
        let activePointerType = null;
        let startX = 0;
        let startY = 0;
        let startTime = 0;
        let hasTriggered = false;
        let windowPointerAttached = false;
        let windowTouchAttached = false;

        function getDirectionCallback(direction) {
            const capitalized =
                direction.charAt(0).toUpperCase() + direction.slice(1);
            const namedHandler = callbackMap[`on${capitalized}`];
            if (typeof namedHandler === "function") {
                return namedHandler;
            }
            const shortHandler = callbackMap[direction];
            if (typeof shortHandler === "function") {
                return shortHandler;
            }
            return null;
        }

        function emitSwipe(direction, dx, dy, duration, event) {
            const details = {
                direction,
                dx,
                dy,
                distance: Math.hypot(dx, dy),
                duration,
                pointerType: activePointerType,
                event
            };

            if (typeof callbackMap.onSwipe === "function") {
                callbackMap.onSwipe(direction, details);
            }

            const dirCallback = getDirectionCallback(direction);
            if (dirCallback) {
                dirCallback(details);
            }
        }

        function evaluateSwipe(clientX, clientY, event) {
            const dx = clientX - startX;
            const dy = clientY - startY;
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);

            if (Math.max(absX, absY) < threshold) {
                return false;
            }

            const duration = Date.now() - startTime;
            if (maxDuration > 0 && duration > maxDuration) {
                return false;
            }

            const direction =
                absX >= absY
                    ? (dx > 0 ? "right" : "left")
                    : (dy > 0 ? "down" : "up");

            hasTriggered = true;
            emitSwipe(direction, dx, dy, duration, event);
            return true;
        }

        function attachWindowPointerListeners() {
            if (windowPointerAttached) {
                return;
            }
            windowPointerAttached = true;
            window.addEventListener("pointermove", handlePointerMove, {
                passive: false
            });
            window.addEventListener("pointerup", handlePointerUp);
            window.addEventListener("pointercancel", handlePointerCancel);
        }

        function detachWindowPointerListeners() {
            if (!windowPointerAttached) {
                return;
            }
            windowPointerAttached = false;
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);
            window.removeEventListener("pointercancel", handlePointerCancel);
        }

        function attachWindowTouchListeners() {
            if (windowTouchAttached) {
                return;
            }
            windowTouchAttached = true;
            window.addEventListener("touchmove", handleTouchMove, {
                passive: false
            });
            window.addEventListener("touchend", handleTouchEnd);
            window.addEventListener("touchcancel", handleTouchCancel);
        }

        function detachWindowTouchListeners() {
            if (!windowTouchAttached) {
                return;
            }
            windowTouchAttached = false;
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("touchend", handleTouchEnd);
            window.removeEventListener("touchcancel", handleTouchCancel);
        }

        function reset() {
            if (
                activePointerId !== null &&
                typeof element.hasPointerCapture === "function" &&
                element.hasPointerCapture(activePointerId)
            ) {
                try {
                    element.releasePointerCapture(activePointerId);
                } catch {
                    // 指標已失效時忽略釋放例外。
                }
            }

            activePointerId = null;
            activeTouchId = null;
            activePointerType = null;
            hasTriggered = false;
            detachWindowPointerListeners();
            detachWindowTouchListeners();
        }

        function handlePointerDown(event) {
            if (destroyed || activePointerId !== null) {
                return;
            }

            if (
                !isPointerAllowed(event, allowedPointerTypes) ||
                !isPrimaryButton(event)
            ) {
                return;
            }

            activePointerId = event.pointerId;
            activePointerType = event.pointerType || "mouse";
            startX = event.clientX;
            startY = event.clientY;
            startTime = Date.now();
            hasTriggered = false;

            attachWindowPointerListeners();

            try {
                element.setPointerCapture(event.pointerId);
            } catch {
                // 合成事件或不支援指標捕獲時改由 window 監聽器維持追蹤。
            }
        }

        function handlePointerMove(event) {
            if (
                destroyed ||
                activePointerId === null ||
                event.pointerId !== activePointerId
            ) {
                return;
            }

            if (shouldPreventDefault && event.cancelable) {
                event.preventDefault();
            }

            if (triggerOnMove && !hasTriggered) {
                if (evaluateSwipe(event.clientX, event.clientY, event)) {
                    reset();
                }
            }
        }

        function handlePointerUp(event) {
            if (
                destroyed ||
                activePointerId === null ||
                event.pointerId !== activePointerId
            ) {
                return;
            }

            if (!hasTriggered) {
                evaluateSwipe(event.clientX, event.clientY, event);
            }

            reset();
        }

        function handlePointerCancel(event) {
            if (
                activePointerId === null ||
                (event && event.pointerId !== activePointerId)
            ) {
                return;
            }

            reset();
        }

        function handleTouchStart(event) {
            if (destroyed || activeTouchId !== null) {
                return;
            }

            if (
                allowedPointerTypes &&
                !allowedPointerTypes.includes("touch")
            ) {
                return;
            }

            const touch = event.changedTouches && event.changedTouches[0];
            if (!touch) {
                return;
            }

            activeTouchId = touch.identifier;
            activePointerType = "touch";
            startX = touch.clientX;
            startY = touch.clientY;
            startTime = Date.now();
            hasTriggered = false;

            attachWindowTouchListeners();
        }

        function handleTouchMove(event) {
            if (destroyed || activeTouchId === null) {
                return;
            }

            const touch = findTouchById(event.changedTouches, activeTouchId);
            if (!touch) {
                return;
            }

            if (shouldPreventDefault && event.cancelable) {
                event.preventDefault();
            }

            if (triggerOnMove && !hasTriggered) {
                if (evaluateSwipe(touch.clientX, touch.clientY, event)) {
                    reset();
                }
            }
        }

        function handleTouchEnd(event) {
            if (destroyed || activeTouchId === null) {
                return;
            }

            const touch = findTouchById(event.changedTouches, activeTouchId);
            if (!touch) {
                return;
            }

            if (!hasTriggered) {
                evaluateSwipe(touch.clientX, touch.clientY, event);
            }

            reset();
        }

        function handleTouchCancel(event) {
            const touch = findTouchById(event.changedTouches, activeTouchId);
            if (!touch) {
                return;
            }

            reset();
        }

        function handleWindowBlur() {
            reset();
        }

        function handleVisibilityChange() {
            if (document.hidden) {
                reset();
            }
        }

        if (usePointer) {
            element.addEventListener("pointerdown", handlePointerDown);
            element.addEventListener("lostpointercapture", handlePointerCancel);
        } else {
            element.addEventListener("touchstart", handleTouchStart, {
                passive: true
            });
        }

        window.addEventListener("blur", handleWindowBlur);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            reset();

            if (usePointer) {
                element.removeEventListener("pointerdown", handlePointerDown);
                element.removeEventListener(
                    "lostpointercapture",
                    handlePointerCancel
                );
            } else {
                element.removeEventListener("touchstart", handleTouchStart);
            }

            window.removeEventListener("blur", handleWindowBlur);
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        }

        return {
            reset,
            destroy
        };
    }

    /**
     * 建立共用觸控方向鍵（Virtual D-pad）DOM 元件，觸控目標 >= 44×44px，
     * 完整處理 `pointerdown` / `pointerup` / `pointercancel` / `lostpointercapture`（並支援 Touch 回退），
     * 防止按鍵卡住並可選用長按連發。
     *
     * @param {HTMLElement|null} container - 要掛載的父容器；傳入 `null` 時僅建立並回傳 `element`。
     * @param {Object} [callbacks] - 事件回呼。
     * @param {Function} [callbacks.onDirectionChange] - 當前方向變化時觸發 `(direction, activeDirections)`；無按壓時為 `null`。
     * @param {Function} [callbacks.onPress] - 方向按下（或長按連發）時觸發 `(direction, meta)`。
     * @param {Function} [callbacks.onRelease] - 方向放開或取消時觸發 `(direction, meta)`。
     * @param {Object} [options] - 選用設定。
     * @param {string} [options.label="方向鍵"] - 根容器的 `aria-label`。
     * @param {string} [options.className=""] - 附加於根容器的自訂 class。
     * @param {string[]} [options.directions=["up","down","left","right"]] - 要顯示的方向清單。
     * @param {"cross"|"horizontal"} [options.layout="cross"] - 排版模式（十字或水平）。
     * @param {Object} [options.labels] - 各方向按鈕顯示文字。
     * @param {Object} [options.ariaLabels] - 各方向按鈕的 `aria-label`。
     * @param {boolean} [options.repeat=false] - 是否啟用長按連發。
     * @param {number} [options.repeatDelay=220] - 長按首次連發延遲（ms）。
     * @param {number} [options.repeatInterval=100] - 長按連發間隔（ms）。
     * @param {boolean} [options.enabled=true] - 初始是否啟用。
     * @param {string[]} [options.allowedPointerTypes] - 允許的 `pointerType` 清單；省略時支援所有指標類型。
     * @returns {{
     *   element: HTMLElement,
     *   getActiveDirection: () => string|null,
     *   getPressedDirections: () => string[],
     *   isPressed: (direction: string) => boolean,
     *   isEnabled: () => boolean,
     *   setEnabled: (nextEnabled: boolean) => void,
     *   reset: () => void,
     *   destroy: () => void
     * }}
     */
    function createVirtualDpad(container, callbacks = {}, options = {}) {
        const hostContainer =
            container instanceof HTMLElement ? container : null;
        const callbackMap =
            callbacks && typeof callbacks === "object" ? callbacks : {};
        const safeOptions = options && typeof options === "object" ? options : {};

        const onDirectionChange =
            typeof callbackMap.onDirectionChange === "function"
                ? callbackMap.onDirectionChange
                : null;
        const onPress =
            typeof callbackMap.onPress === "function"
                ? callbackMap.onPress
                : null;
        const onRelease =
            typeof callbackMap.onRelease === "function"
                ? callbackMap.onRelease
                : null;

        const label =
            typeof safeOptions.label === "string" && safeOptions.label.trim()
                ? safeOptions.label.trim()
                : "方向鍵";
        const extraClassName =
            typeof safeOptions.className === "string"
                ? safeOptions.className.trim()
                : "";
        const directions =
            Array.isArray(safeOptions.directions) &&
            safeOptions.directions.length > 0
                ? safeOptions.directions.filter(dir =>
                    DIRECTIONS.includes(dir)
                )
                : DIRECTIONS.slice();
        const layout =
            safeOptions.layout === "horizontal" ? "horizontal" : "cross";
        const labels = {
            ...DEFAULT_DPAD_LABELS,
            ...(safeOptions.labels && typeof safeOptions.labels === "object"
                ? safeOptions.labels
                : {})
        };
        const ariaLabels = {
            ...DEFAULT_DPAD_ARIA_LABELS,
            ...(safeOptions.ariaLabels &&
            typeof safeOptions.ariaLabels === "object"
                ? safeOptions.ariaLabels
                : {})
        };

        const repeatEnabled = Boolean(safeOptions.repeat);
        const repeatDelay =
            typeof safeOptions.repeatDelay === "number" &&
            Number.isFinite(safeOptions.repeatDelay) &&
            safeOptions.repeatDelay >= 0
                ? safeOptions.repeatDelay
                : DEFAULT_REPEAT_DELAY_MS;
        const repeatInterval =
            typeof safeOptions.repeatInterval === "number" &&
            Number.isFinite(safeOptions.repeatInterval) &&
            safeOptions.repeatInterval > 0
                ? safeOptions.repeatInterval
                : DEFAULT_REPEAT_INTERVAL_MS;
        const allowedPointerTypes = normalizeAllowedPointerTypes(
            safeOptions.allowedPointerTypes
        );
        const usePointer = supportsPointerEvents();

        const root = document.createElement("div");
        root.className = extraClassName
            ? `ma-dpad ma-dpad--${layout} ${extraClassName}`
            : `ma-dpad ma-dpad--${layout}`;
        root.setAttribute("role", "group");
        root.setAttribute("aria-label", label);

        const buttonsByDirection = new Map();
        const activePointersByDirection = new Map();
        const repeatTimersByDirection = new Map();
        const pressedOrder = [];

        let enabled = safeOptions.enabled !== false;
        let destroyed = false;
        let lastEmittedDirection = null;
        let windowEndListenersAttached = false;
        const buttonListenerCleanups = [];

        function hasAnyActivePointer() {
            for (const tokens of activePointersByDirection.values()) {
                if (tokens.size > 0) {
                    return true;
                }
            }
            return false;
        }

        function handleWindowPointerEnd(event) {
            const directionsSnapshot = pressedOrder.slice();
            directionsSnapshot.forEach(direction => {
                releaseDirection(
                    direction,
                    event.pointerId,
                    event.pointerType || "mouse"
                );
            });
        }

        function handleWindowTouchEnd(event) {
            const touches = event.changedTouches;
            if (!touches) {
                return;
            }
            const directionsSnapshot = pressedOrder.slice();
            directionsSnapshot.forEach(direction => {
                for (let index = 0; index < touches.length; index++) {
                    releaseDirection(
                        direction,
                        `touch:${touches[index].identifier}`,
                        "touch"
                    );
                }
            });
        }

        function attachWindowEndListeners() {
            if (windowEndListenersAttached) {
                return;
            }
            windowEndListenersAttached = true;
            if (usePointer) {
                window.addEventListener("pointerup", handleWindowPointerEnd);
                window.addEventListener(
                    "pointercancel",
                    handleWindowPointerEnd
                );
            } else {
                window.addEventListener("touchend", handleWindowTouchEnd);
                window.addEventListener("touchcancel", handleWindowTouchEnd);
            }
        }

        function detachWindowEndListeners() {
            if (!windowEndListenersAttached) {
                return;
            }
            windowEndListenersAttached = false;
            if (usePointer) {
                window.removeEventListener(
                    "pointerup",
                    handleWindowPointerEnd
                );
                window.removeEventListener(
                    "pointercancel",
                    handleWindowPointerEnd
                );
            } else {
                window.removeEventListener("touchend", handleWindowTouchEnd);
                window.removeEventListener(
                    "touchcancel",
                    handleWindowTouchEnd
                );
            }
        }

        function getActiveDirection() {
            if (pressedOrder.length === 0) {
                return null;
            }
            return pressedOrder[pressedOrder.length - 1];
        }

        function emitDirectionChangeIfNeeded() {
            const nextDirection = getActiveDirection();
            if (nextDirection === lastEmittedDirection) {
                return;
            }
            lastEmittedDirection = nextDirection;
            if (onDirectionChange) {
                onDirectionChange(nextDirection, pressedOrder.slice());
            }
        }

        function clearRepeatTimers(direction) {
            const timers = repeatTimersByDirection.get(direction);
            if (!timers) {
                return;
            }
            if (timers.timeoutId !== null) {
                window.clearTimeout(timers.timeoutId);
            }
            if (timers.intervalId !== null) {
                window.clearInterval(timers.intervalId);
            }
            repeatTimersByDirection.delete(direction);
        }

        function scheduleRepeat(direction, pointerType) {
            if (!repeatEnabled || destroyed || !enabled) {
                return;
            }

            clearRepeatTimers(direction);

            const timers = {
                timeoutId: null,
                intervalId: null
            };

            timers.timeoutId = window.setTimeout(() => {
                timers.timeoutId = null;

                if (destroyed || !enabled || !isPressed(direction)) {
                    clearRepeatTimers(direction);
                    return;
                }

                if (onPress) {
                    onPress(direction, {
                        repeat: true,
                        pointerType
                    });
                }

                timers.intervalId = window.setInterval(() => {
                    if (destroyed || !enabled || !isPressed(direction)) {
                        clearRepeatTimers(direction);
                        return;
                    }

                    if (onPress) {
                        onPress(direction, {
                            repeat: true,
                            pointerType
                        });
                    }
                }, repeatInterval);
            }, repeatDelay);

            repeatTimersByDirection.set(direction, timers);
        }

        function applyEnabledState() {
            const disabled = destroyed || !enabled;
            root.classList.toggle("is-disabled", disabled);
            buttonsByDirection.forEach(button => {
                button.disabled = disabled;
                button.setAttribute("aria-disabled", String(disabled));
            });
        }

        function pressDirection(direction, token, pointerType) {
            if (destroyed || !enabled) {
                return;
            }

            let activeTokens = activePointersByDirection.get(direction);
            if (!activeTokens) {
                activeTokens = new Set();
                activePointersByDirection.set(direction, activeTokens);
            }

            const wasPressed = activeTokens.size > 0;
            activeTokens.add(token);
            attachWindowEndListeners();

            if (!wasPressed) {
                const button = buttonsByDirection.get(direction);
                if (button) {
                    button.classList.add("is-pressed");
                    button.setAttribute("aria-pressed", "true");
                }

                const existingIndex = pressedOrder.indexOf(direction);
                if (existingIndex !== -1) {
                    pressedOrder.splice(existingIndex, 1);
                }
                pressedOrder.push(direction);

                if (onPress) {
                    onPress(direction, {
                        repeat: false,
                        pointerType
                    });
                }

                emitDirectionChangeIfNeeded();
                scheduleRepeat(direction, pointerType);
            }
        }

        function releaseDirection(direction, token, pointerType, forceAll = false) {
            const activeTokens = activePointersByDirection.get(direction);
            if (!activeTokens || activeTokens.size === 0) {
                return;
            }

            if (forceAll) {
                activeTokens.clear();
            } else if (!activeTokens.delete(token)) {
                return;
            }

            if (activeTokens.size > 0) {
                return;
            }

            clearRepeatTimers(direction);

            const button = buttonsByDirection.get(direction);
            if (button) {
                button.classList.remove("is-pressed");
                button.setAttribute("aria-pressed", "false");
            }

            const index = pressedOrder.indexOf(direction);
            if (index !== -1) {
                pressedOrder.splice(index, 1);
            }

            if (onRelease) {
                onRelease(direction, {
                    pointerType
                });
            }

            emitDirectionChangeIfNeeded();

            if (!hasAnyActivePointer()) {
                detachWindowEndListeners();
            }
        }

        function isPressed(direction) {
            const activeTokens = activePointersByDirection.get(direction);
            return Boolean(activeTokens && activeTokens.size > 0);
        }

        function getPressedDirections() {
            return pressedOrder.slice();
        }

        function reset() {
            const directionsToRelease = pressedOrder.slice();
            directionsToRelease.forEach(direction => {
                const button = buttonsByDirection.get(direction);
                const activeTokens = activePointersByDirection.get(direction);
                if (
                    button &&
                    activeTokens &&
                    typeof button.hasPointerCapture === "function"
                ) {
                    activeTokens.forEach(token => {
                        if (
                            typeof token === "number" &&
                            button.hasPointerCapture(token)
                        ) {
                            try {
                                button.releasePointerCapture(token);
                            } catch {
                                // 指標已失效時忽略釋放例外。
                            }
                        }
                    });
                }

                releaseDirection(direction, null, null, true);
            });

            repeatTimersByDirection.forEach((_, direction) => {
                clearRepeatTimers(direction);
            });

            detachWindowEndListeners();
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

        directions.forEach(direction => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = `ma-dpad-btn ma-dpad-btn--${direction}`;
            button.dataset.direction = direction;
            button.textContent = labels[direction] || direction;
            button.setAttribute(
                "aria-label",
                ariaLabels[direction] || direction
            );
            button.setAttribute("aria-pressed", "false");

            buttonsByDirection.set(direction, button);
            activePointersByDirection.set(direction, new Set());

            if (usePointer) {
                const onPointerDown = event => {
                    if (
                        destroyed ||
                        !enabled ||
                        !isPointerAllowed(event, allowedPointerTypes) ||
                        !isPrimaryButton(event)
                    ) {
                        return;
                    }

                    if (event.cancelable) {
                        event.preventDefault();
                    }

                    try {
                        button.setPointerCapture(event.pointerId);
                    } catch {
                        // 合成事件或不支援指標捕獲時略過。
                    }

                    pressDirection(
                        direction,
                        event.pointerId,
                        event.pointerType || "mouse"
                    );
                };

                const onPointerEnd = event => {
                    if (
                        typeof button.hasPointerCapture === "function" &&
                        button.hasPointerCapture(event.pointerId)
                    ) {
                        try {
                            button.releasePointerCapture(event.pointerId);
                        } catch {
                            // 指標已失效時忽略釋放例外。
                        }
                    }

                    releaseDirection(
                        direction,
                        event.pointerId,
                        event.pointerType || "mouse"
                    );
                };

                button.addEventListener("pointerdown", onPointerDown, {
                    passive: false
                });
                button.addEventListener("pointerup", onPointerEnd);
                button.addEventListener("pointercancel", onPointerEnd);
                button.addEventListener("lostpointercapture", onPointerEnd);
                button.addEventListener("contextmenu", handleContextMenu);

                buttonListenerCleanups.push(() => {
                    button.removeEventListener("pointerdown", onPointerDown);
                    button.removeEventListener("pointerup", onPointerEnd);
                    button.removeEventListener("pointercancel", onPointerEnd);
                    button.removeEventListener(
                        "lostpointercapture",
                        onPointerEnd
                    );
                    button.removeEventListener(
                        "contextmenu",
                        handleContextMenu
                    );
                });
            } else {
                const onTouchStart = event => {
                    if (destroyed || !enabled) {
                        return;
                    }

                    if (
                        allowedPointerTypes &&
                        !allowedPointerTypes.includes("touch")
                    ) {
                        return;
                    }

                    if (event.cancelable) {
                        event.preventDefault();
                    }

                    const touches = event.changedTouches;
                    for (let index = 0; index < touches.length; index++) {
                        pressDirection(
                            direction,
                            `touch:${touches[index].identifier}`,
                            "touch"
                        );
                    }
                };

                const onTouchEnd = event => {
                    const touches = event.changedTouches;
                    for (let index = 0; index < touches.length; index++) {
                        releaseDirection(
                            direction,
                            `touch:${touches[index].identifier}`,
                            "touch"
                        );
                    }
                };

                button.addEventListener("touchstart", onTouchStart, {
                    passive: false
                });
                button.addEventListener("touchend", onTouchEnd);
                button.addEventListener("touchcancel", onTouchEnd);
                button.addEventListener("contextmenu", handleContextMenu);

                buttonListenerCleanups.push(() => {
                    button.removeEventListener("touchstart", onTouchStart);
                    button.removeEventListener("touchend", onTouchEnd);
                    button.removeEventListener("touchcancel", onTouchEnd);
                    button.removeEventListener(
                        "contextmenu",
                        handleContextMenu
                    );
                });
            }

            root.appendChild(button);
        });

        window.addEventListener("blur", handleWindowBlur);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        applyEnabledState();

        if (hostContainer) {
            hostContainer.appendChild(root);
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

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            enabled = false;
            reset();
            applyEnabledState();

            buttonListenerCleanups.forEach(cleanup => cleanup());
            buttonListenerCleanups.length = 0;

            window.removeEventListener("blur", handleWindowBlur);
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            if (root.parentNode) {
                root.parentNode.removeChild(root);
            }
        }

        return {
            element: root,
            getActiveDirection,
            getPressedDirections,
            isPressed,
            isEnabled,
            setEnabled,
            reset,
            destroy
        };
    }

    /**
     * 封裝 `requestAnimationFrame` 遊戲主迴圈，提供上限化 delta-time（防止切換分頁造成的時間暴衝）、
     * 暫停／繼續與完整清理機制。
     *
     * @param {(dtMs: number, info: {
     *   dtMs: number,
     *   dtSeconds: number,
     *   rawDeltaMs: number,
     *   timestamp: number,
     *   elapsedMs: number
     * }) => void} callback - 每幀執行的更新／繪製函式。
     * @param {Object} [options] - 選用設定。
     * @param {number} [options.maxDeltaMs=50] - 單幀 delta-time 上限（ms）。
     * @param {boolean} [options.autoPauseOnHidden=false] - 設為 `true` 時，頁面隱藏自動暫停、恢復顯示後自動繼續。
     * @returns {{
     *   start: () => void,
     *   stop: () => void,
     *   pause: () => void,
     *   resume: () => void,
     *   isRunning: () => boolean,
     *   isPaused: () => boolean,
     *   destroy: () => void
     * }}
     */
    function createGameLoop(callback, options = {}) {
        if (typeof callback !== "function") {
            throw new TypeError(
                "MiniArcadeUtils.createGameLoop: callback 必須為函式。"
            );
        }

        const safeOptions = options && typeof options === "object" ? options : {};
        const maxDeltaMs =
            typeof safeOptions.maxDeltaMs === "number" &&
            Number.isFinite(safeOptions.maxDeltaMs) &&
            safeOptions.maxDeltaMs > 0
                ? safeOptions.maxDeltaMs
                : DEFAULT_MAX_DELTA_MS;
        const autoPauseOnHidden = Boolean(safeOptions.autoPauseOnHidden);

        let rafId = null;
        let running = false;
        let paused = false;
        let pausedByVisibility = false;
        let destroyed = false;
        let lastTimestamp = null;
        let elapsedMs = 0;

        function cancelScheduledFrame() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        function tick(timestamp) {
            rafId = null;

            if (destroyed || !running || paused) {
                return;
            }

            const rawDeltaMs =
                lastTimestamp === null
                    ? 0
                    : Math.max(0, timestamp - lastTimestamp);
            lastTimestamp = timestamp;

            const dtMs = Math.min(rawDeltaMs, maxDeltaMs);
            elapsedMs += dtMs;

            callback(dtMs, {
                dtMs,
                dtSeconds: dtMs / 1000,
                rawDeltaMs,
                timestamp,
                elapsedMs
            });

            if (!destroyed && running && !paused) {
                rafId = window.requestAnimationFrame(tick);
            }
        }

        function start() {
            if (destroyed) {
                return;
            }

            if (running) {
                if (paused) {
                    resume();
                }
                return;
            }

            running = true;
            paused = false;
            pausedByVisibility = false;
            lastTimestamp = null;
            elapsedMs = 0;
            rafId = window.requestAnimationFrame(tick);
        }

        function stop() {
            cancelScheduledFrame();
            running = false;
            paused = false;
            pausedByVisibility = false;
            lastTimestamp = null;
            elapsedMs = 0;
        }

        function pause() {
            if (destroyed || !running || paused) {
                return;
            }

            paused = true;
            cancelScheduledFrame();
            lastTimestamp = null;
        }

        function resume() {
            if (destroyed || !running || !paused) {
                return;
            }

            paused = false;
            pausedByVisibility = false;
            lastTimestamp = null;
            rafId = window.requestAnimationFrame(tick);
        }

        function isRunning() {
            return !destroyed && running;
        }

        function isPaused() {
            return !destroyed && running && paused;
        }

        function handleVisibilityChange() {
            if (!autoPauseOnHidden || destroyed || !running) {
                return;
            }

            if (document.hidden) {
                if (!paused) {
                    pausedByVisibility = true;
                    pause();
                }
            } else if (pausedByVisibility) {
                pausedByVisibility = false;
                resume();
            }
        }

        if (autoPauseOnHidden) {
            document.addEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            destroyed = true;
            stop();

            if (autoPauseOnHidden) {
                document.removeEventListener(
                    "visibilitychange",
                    handleVisibilityChange
                );
            }
        }

        return {
            start,
            stop,
            pause,
            resume,
            isRunning,
            isPaused,
            destroy
        };
    }

    const KEY_CODE_MAP = {
        Space: " ",
        ArrowUp: "arrowup",
        ArrowDown: "arrowdown",
        ArrowLeft: "arrowleft",
        ArrowRight: "arrowright",
        Enter: "enter",
        NumpadEnter: "enter",
        Escape: "escape",
        Slash: "/",
        NumpadDivide: "/"
    };

    function toHalfWidthAscii(value) {
        if (typeof value !== "string" || !value) {
            return "";
        }

        let result = "";

        for (let index = 0; index < value.length; index++) {
            const charCode = value.charCodeAt(index);

            if (charCode === 0x3000) {
                result += " ";
            } else if (charCode >= 0xff01 && charCode <= 0xff5e) {
                result += String.fromCharCode(charCode - 0xfee0);
            } else {
                result += value[index];
            }
        }

        return result;
    }

    function normalizeKeyCode(code) {
        if (typeof code !== "string" || !code) {
            return "";
        }

        if (Object.prototype.hasOwnProperty.call(KEY_CODE_MAP, code)) {
            return KEY_CODE_MAP[code];
        }

        if (/^Key[A-Z]$/.test(code)) {
            return code.slice(3).toLowerCase();
        }

        if (/^Digit[0-9]$/.test(code)) {
            return code.slice(5);
        }

        if (/^Numpad[0-9]$/.test(code)) {
            return code.slice(6);
        }

        return "";
    }

    /**
     * 將 KeyboardEvent 標準化為小寫遊戲按鍵字串，
     * 支援中文輸入法（注音／倉頡／IME 的 `Process` 或非拉丁字元）、全形字元與大寫鎖定，
     * 並保留非 QWERTY 拉丁鍵盤配置與合成事件的相容性。
     *
     * @param {KeyboardEvent} event
     * @returns {string}
     */
    function normalizeKeyboardKey(event) {
        if (!event || typeof event !== "object") {
            return "";
        }

        const rawKey =
            typeof event.key === "string"
                ? toHalfWidthAscii(event.key).toLowerCase()
                : "";

        if (
            rawKey === " " ||
            rawKey === "/" ||
            rawKey === "?" ||
            rawKey === "enter" ||
            rawKey === "escape" ||
            rawKey === "arrowup" ||
            rawKey === "arrowdown" ||
            rawKey === "arrowleft" ||
            rawKey === "arrowright" ||
            /^[a-z0-9]$/.test(rawKey)
        ) {
            return rawKey;
        }

        if (event.code === "Slash" && event.shiftKey) {
            return "?";
        }

        const codeKey = normalizeKeyCode(event.code);

        if (codeKey) {
            return codeKey;
        }

        return rawKey;
    }

    const FLOATING_JOY_BASE_RADIUS = 62;
    const FLOATING_JOY_FULL_INPUT_R = 46;
    const FLOATING_JOY_OVER_TRAVEL_MAX = 36;
    const FLOATING_JOY_HARD_STOP_R =
        FLOATING_JOY_FULL_INPUT_R + FLOATING_JOY_OVER_TRAVEL_MAX;
    const FLOATING_JOY_PEEK_OPACITY = 0.34;
    const FLOATING_JOY_PEEK_SCALE = 0.92;
    const FLOATING_JOY_HIDDEN_SCALE = 0.88;
    const FLOATING_JOY_DEFAULT_EDGE_PADDING = 8;
    const FLOATING_JOY_DEFAULT_PEEK_INSET_X = 20;
    const FLOATING_JOY_DEFAULT_PEEK_INSET_Y = 20;
    const FLOATING_JOY_MAX_DT = 0.032;
    const FLOATING_JOY_PHYSICS_SUBSTEP = 0.004;
    const FLOATING_JOY_DYNAMIC_FOLLOW_RATE = 18;
    const FLOATING_JOY_DEFAULT_IGNORE_SELECTOR =
        "button, input, select, textarea, a, [data-joystick-ignore]";

    const FLOATING_JOY_FEELS = {
        silky: {
            followRate: 28,
            overDampFactor: 0.62,
            stiffness: 340,
            damping: 26,
            overSpan: 120,
            deadzone: 0.1,
            curve: 1.45
        },
        crisp: {
            followRate: 44,
            overDampFactor: 0.45,
            stiffness: 560,
            damping: 47,
            overSpan: 95,
            deadzone: 0.08,
            curve: 1.15
        },
        weighted: {
            followRate: 17,
            overDampFactor: 0.72,
            stiffness: 210,
            damping: 27,
            overSpan: 145,
            deadzone: 0.12,
            curve: 1.75
        }
    };

    /**
     * 建立平台級「柔霧動態浮現搖桿（Floating Soft Minimal Joystick）」共用元件。
     * 由 `requestAnimationFrame` 與上限化 `dt = Math.min(0.032, deltaSec)` 驅動物理：
     * 支援 `0 -> 46px` 1:1 跟隨、超界（`46 -> 82px`）三次緩出與距離阻尼衰減、
     * 極限停駐仍維持 360° 100% 輸出、二階彈簧回中（可中途無縫承接速度）以及 `peek`/`hidden` 待機模式。
     *
     * @param {HTMLElement} container - 觸控感應與搖桿掛載容器。
     * @param {Object} [options] - 選用設定。
     * @param {"silky"|"crisp"|"weighted"} [options.feel="silky"] - 手感預設。
     * @param {"peek"|"hidden"} [options.idleMode="peek"] - 未觸碰時的待機模式。
     * @param {boolean} [options.dynamicFollow=false] - 是否在超界拖曳時牽引底座跟隨。
     * @param {(vec: {x: number, y: number, magnitude: number, angle: number, active: boolean}) => void} [options.onChange] - 向量改變時觸發。
     * @param {(vec: {x: number, y: number, magnitude: number, angle: number, active: boolean}, details?: {pointerType: string|null}) => void} [options.onStart] - 按下開始拖曳時觸發。
     * @param {(vec: {x: number, y: number, magnitude: number, angle: number, active: boolean}) => void} [options.onEnd] - 放開、取消或重置時觸發。
     * @param {number} [options.edgePadding=8] - 底座邊緣內縮安全距離（px）。
     * @param {number|{x?: number, y?: number}} [options.peekInset={x: 20, y: 20}] - `peek` 模式左下角內縮間距（px）。
     * @param {string[]|null} [options.allowedPointerTypes=null] - 允許的指標類型；省略時支援所有類型。
     * @param {boolean} [options.enabled=true] - 初始是否啟用。
     * @param {string} [options.className=""] - 附加於 `.ma-floating-joy` 的自訂 class。
     * @param {string|false|null} [options.ignoreSelector] - 按下命中該選擇器時不搶佔事件（預設忽略按鈕與表單控制項）。
     * @returns {{
     *   element: HTMLElement,
     *   getVector: () => {x: number, y: number, magnitude: number, angle: number, active: boolean},
     *   setOptions: (partialOptions: Object) => void,
     *   reset: () => void,
     *   isEnabled: () => boolean,
     *   setEnabled: (nextEnabled: boolean) => void,
     *   destroy: () => void
     * }}
     */
    function createFloatingJoystick(container, options = {}) {
        if (!(container instanceof HTMLElement)) {
            throw new TypeError(
                "MiniArcadeUtils.createFloatingJoystick: container 必須為 HTMLElement。"
            );
        }

        const safeOptions = options && typeof options === "object" ? options : {};
        const usePointer = supportsPointerEvents();
        const reducedMotionQuery =
            typeof window !== "undefined" &&
            typeof window.matchMedia === "function"
                ? window.matchMedia("(prefers-reduced-motion: reduce)")
                : null;

        function clampNum(value, min, max) {
            return Math.max(min, Math.min(max, value));
        }

        function normalizeZero(value) {
            return value === 0 ? 0 : value;
        }

        function isReducedMotion() {
            return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
        }

        const config = {
            feel: "silky",
            idleMode: "peek",
            dynamicFollow: false,
            followRate: FLOATING_JOY_FEELS.silky.followRate,
            overDampFactor: FLOATING_JOY_FEELS.silky.overDampFactor,
            stiffness: FLOATING_JOY_FEELS.silky.stiffness,
            damping: FLOATING_JOY_FEELS.silky.damping,
            overSpan: FLOATING_JOY_FEELS.silky.overSpan,
            deadzone: FLOATING_JOY_FEELS.silky.deadzone,
            curve: FLOATING_JOY_FEELS.silky.curve,
            edgePadding: FLOATING_JOY_DEFAULT_EDGE_PADDING,
            peekInsetX: FLOATING_JOY_DEFAULT_PEEK_INSET_X,
            peekInsetY: FLOATING_JOY_DEFAULT_PEEK_INSET_Y,
            allowedPointerTypes: null,
            ignoreSelector: FLOATING_JOY_DEFAULT_IGNORE_SELECTOR,
            onChange: null,
            onStart: null,
            onEnd: null
        };

        let enabled = true;
        let destroyed = false;

        function applyOptions(sourceOptions, isInitial = false) {
            if (!sourceOptions || typeof sourceOptions !== "object") {
                return;
            }

            if (
                typeof sourceOptions.feel === "string" &&
                Object.prototype.hasOwnProperty.call(
                    FLOATING_JOY_FEELS,
                    sourceOptions.feel
                )
            ) {
                config.feel = sourceOptions.feel;
                const preset = FLOATING_JOY_FEELS[config.feel];
                config.followRate = preset.followRate;
                config.overDampFactor = preset.overDampFactor;
                config.stiffness = preset.stiffness;
                config.damping = preset.damping;
                config.overSpan = preset.overSpan;
                config.deadzone = preset.deadzone;
                config.curve = preset.curve;
            }

            if (
                sourceOptions.idleMode === "peek" ||
                sourceOptions.idleMode === "hidden"
            ) {
                config.idleMode = sourceOptions.idleMode;
            }

            if (typeof sourceOptions.dynamicFollow === "boolean") {
                config.dynamicFollow = sourceOptions.dynamicFollow;
            }

            if (
                typeof sourceOptions.followRate === "number" &&
                Number.isFinite(sourceOptions.followRate) &&
                sourceOptions.followRate > 0
            ) {
                config.followRate = sourceOptions.followRate;
            }

            if (
                typeof sourceOptions.overDampFactor === "number" &&
                Number.isFinite(sourceOptions.overDampFactor)
            ) {
                config.overDampFactor = clampNum(
                    sourceOptions.overDampFactor,
                    0,
                    0.95
                );
            }

            if (
                typeof sourceOptions.stiffness === "number" &&
                Number.isFinite(sourceOptions.stiffness) &&
                sourceOptions.stiffness > 0
            ) {
                config.stiffness = Math.min(sourceOptions.stiffness, 2000);
            }

            if (
                typeof sourceOptions.damping === "number" &&
                Number.isFinite(sourceOptions.damping) &&
                sourceOptions.damping > 0
            ) {
                config.damping = Math.min(sourceOptions.damping, 200);
            }

            if (
                typeof sourceOptions.overSpan === "number" &&
                Number.isFinite(sourceOptions.overSpan) &&
                sourceOptions.overSpan > 0
            ) {
                config.overSpan = sourceOptions.overSpan;
            }

            if (
                typeof sourceOptions.deadzone === "number" &&
                Number.isFinite(sourceOptions.deadzone)
            ) {
                config.deadzone = clampNum(sourceOptions.deadzone, 0, 0.95);
            }

            if (
                typeof sourceOptions.curve === "number" &&
                Number.isFinite(sourceOptions.curve) &&
                sourceOptions.curve > 0
            ) {
                config.curve = sourceOptions.curve;
            }

            if (
                typeof sourceOptions.edgePadding === "number" &&
                Number.isFinite(sourceOptions.edgePadding) &&
                sourceOptions.edgePadding >= 0
            ) {
                config.edgePadding = sourceOptions.edgePadding;
            }

            if (
                typeof sourceOptions.peekInset === "number" &&
                Number.isFinite(sourceOptions.peekInset) &&
                sourceOptions.peekInset >= 0
            ) {
                config.peekInsetX = sourceOptions.peekInset;
                config.peekInsetY = sourceOptions.peekInset;
            } else if (
                sourceOptions.peekInset &&
                typeof sourceOptions.peekInset === "object"
            ) {
                if (
                    typeof sourceOptions.peekInset.x === "number" &&
                    Number.isFinite(sourceOptions.peekInset.x) &&
                    sourceOptions.peekInset.x >= 0
                ) {
                    config.peekInsetX = sourceOptions.peekInset.x;
                }
                if (
                    typeof sourceOptions.peekInset.y === "number" &&
                    Number.isFinite(sourceOptions.peekInset.y) &&
                    sourceOptions.peekInset.y >= 0
                ) {
                    config.peekInsetY = sourceOptions.peekInset.y;
                }
            }

            if (sourceOptions.allowedPointerTypes !== undefined) {
                config.allowedPointerTypes = normalizeAllowedPointerTypes(
                    sourceOptions.allowedPointerTypes
                );
            }

            if (sourceOptions.ignoreSelector !== undefined) {
                config.ignoreSelector =
                    typeof sourceOptions.ignoreSelector === "string"
                        ? sourceOptions.ignoreSelector
                        : null;
            }

            if (sourceOptions.onChange !== undefined) {
                config.onChange =
                    typeof sourceOptions.onChange === "function"
                        ? sourceOptions.onChange
                        : null;
            }

            if (sourceOptions.onStart !== undefined) {
                config.onStart =
                    typeof sourceOptions.onStart === "function"
                        ? sourceOptions.onStart
                        : null;
            }

            if (sourceOptions.onEnd !== undefined) {
                config.onEnd =
                    typeof sourceOptions.onEnd === "function"
                        ? sourceOptions.onEnd
                        : null;
            }

            if (
                isInitial &&
                sourceOptions.enabled === false
            ) {
                enabled = false;
            } else if (
                !isInitial &&
                typeof sourceOptions.enabled === "boolean"
            ) {
                enabled = sourceOptions.enabled;
            }
        }

        applyOptions(safeOptions, true);

        const extraClassName =
            typeof safeOptions.className === "string"
                ? safeOptions.className.trim()
                : "";

        const baseEl = document.createElement("div");
        const dotEl = document.createElement("span");
        const knobEl = document.createElement("div");

        baseEl.className = extraClassName
            ? `ma-floating-joy ${extraClassName}`
            : "ma-floating-joy";
        baseEl.setAttribute("aria-hidden", "true");
        baseEl.setAttribute("role", "presentation");

        dotEl.className = "ma-floating-joy-dot";
        dotEl.setAttribute("aria-hidden", "true");

        knobEl.className = "ma-floating-joy-knob";
        knobEl.setAttribute("aria-hidden", "true");

        baseEl.appendChild(dotEl);
        baseEl.appendChild(knobEl);

        const addedHostClass =
            !container.classList.contains("ma-floating-joy-host");
        if (addedHostClass) {
            container.classList.add("ma-floating-joy-host");
        }

        const computedPosition =
            typeof window.getComputedStyle === "function"
                ? window.getComputedStyle(container).position
                : "";
        const addedPositionClass =
            computedPosition === "static" &&
            !container.classList.contains("ma-floating-joy-host--positioned");
        if (addedPositionClass) {
            container.classList.add("ma-floating-joy-host--positioned");
        }

        container.appendChild(baseEl);

        function createNeutralVector() {
            return {
                x: 0,
                y: 0,
                magnitude: 0,
                angle: 0,
                active: false
            };
        }

        function isSameVector(first, second) {
            return (
                first.x === second.x &&
                first.y === second.y &&
                first.magnitude === second.magnitude &&
                first.angle === second.angle &&
                first.active === second.active
            );
        }

        function measureContainer() {
            const rect = container.getBoundingClientRect();
            const width =
                container.clientWidth > 0 ? container.clientWidth : rect.width;
            const height =
                container.clientHeight > 0 ? container.clientHeight : rect.height;

            return {
                left: rect.left + (container.clientLeft || 0),
                top: rect.top + (container.clientTop || 0),
                width: Number.isFinite(width) && width > 0 ? width : 0,
                height: Number.isFinite(height) && height > 0 ? height : 0
            };
        }

        function clampAnchor(x, y, width, height) {
            if (
                !Number.isFinite(width) ||
                !Number.isFinite(height) ||
                width <= 0 ||
                height <= 0
            ) {
                return {
                    x: FLOATING_JOY_BASE_RADIUS,
                    y: FLOATING_JOY_BASE_RADIUS
                };
            }

            const padX =
                width <= FLOATING_JOY_BASE_RADIUS * 2
                    ? width / 2
                    : Math.min(
                          FLOATING_JOY_BASE_RADIUS + config.edgePadding,
                          width / 2
                      );
            const padY =
                height <= FLOATING_JOY_BASE_RADIUS * 2
                    ? height / 2
                    : Math.min(
                          FLOATING_JOY_BASE_RADIUS + config.edgePadding,
                          height / 2
                      );

            return {
                x: clampNum(x, padX, width - padX),
                y: clampNum(y, padY, height - padY)
            };
        }

        function getRestPosition(width, height) {
            if (width <= 0 || height <= 0) {
                return {
                    x: FLOATING_JOY_BASE_RADIUS + config.peekInsetX,
                    y: FLOATING_JOY_BASE_RADIUS + config.peekInsetY
                };
            }

            return clampAnchor(
                FLOATING_JOY_BASE_RADIUS + config.peekInsetX,
                height - FLOATING_JOY_BASE_RADIUS - config.peekInsetY,
                width,
                height
            );
        }

        function getTargetIdleOpacity() {
            if (config.idleMode === "hidden") {
                return 0;
            }
            return enabled ? FLOATING_JOY_PEEK_OPACITY : 0.2;
        }

        function getTargetIdleScale() {
            return config.idleMode === "peek"
                ? FLOATING_JOY_PEEK_SCALE
                : FLOATING_JOY_HIDDEN_SCALE;
        }

        function computeVector(dx, dy, isActive) {
            if (!isActive) {
                return createNeutralVector();
            }

            const dist = Math.hypot(dx, dy);
            const rawMag = Math.min(1, dist / FLOATING_JOY_FULL_INPUT_R);

            if (
                dist === 0 ||
                rawMag <= config.deadzone ||
                config.deadzone >= 1
            ) {
                return {
                    x: 0,
                    y: 0,
                    magnitude: 0,
                    angle: 0,
                    active: true
                };
            }

            const rescaled = clampNum(
                (rawMag - config.deadzone) / (1 - config.deadzone),
                0,
                1
            );
            const curved = normalizeZero(
                clampNum(Math.pow(rescaled, config.curve), 0, 1)
            );
            const angle = normalizeZero(Math.atan2(dy, dx));
            const ux = dx / dist;
            const uy = dy / dist;

            return {
                x: normalizeZero(clampNum(ux * curved, -1, 1)),
                y: normalizeZero(clampNum(uy * curved, -1, 1)),
                magnitude: curved,
                angle,
                active: true
            };
        }

        const initialMetrics = measureContainer();
        let containerWidth = initialMetrics.width;
        let containerHeight = initialMetrics.height;
        const initialRest = getRestPosition(containerWidth, containerHeight);

        let vector = createNeutralVector();
        let active = false;
        let activePointerId = null;
        let activeTouchId = null;
        let activePointerType = null;
        let lastHandledMoveEvent = null;
        let windowPointerAttached = false;
        let windowTouchAttached = false;
        let rafId = null;
        let lastFrameTime = null;

        let anchorX = initialRest.x;
        let anchorY = initialRest.y;
        let originX = initialRest.x;
        let originY = initialRest.y;
        let pointerX = initialRest.x;
        let pointerY = initialRest.y;

        let baseX = initialRest.x;
        let baseY = initialRest.y;
        let baseOpacity = getTargetIdleOpacity();
        let baseScale = getTargetIdleScale();

        let knobX = 0;
        let knobY = 0;
        let knobVelX = 0;
        let knobVelY = 0;
        let carryVelX = 0;
        let carryVelY = 0;
        let knobScale = 1;

        function applyEnabledClass() {
            baseEl.classList.toggle("is-disabled", destroyed || !enabled);
        }

        function renderDom() {
            const translateX = baseX - FLOATING_JOY_BASE_RADIUS;
            const translateY = baseY - FLOATING_JOY_BASE_RADIUS;

            baseEl.style.transform =
                `translate3d(${translateX.toFixed(3)}px, ${translateY.toFixed(3)}px, 0) scale(${baseScale.toFixed(4)})`;
            baseEl.style.opacity = clampNum(baseOpacity, 0, 1).toFixed(4);
            knobEl.style.transform =
                `translate3d(${knobX.toFixed(3)}px, ${knobY.toFixed(3)}px, 0) scale(${knobScale.toFixed(4)})`;
        }

        function emitVector(nextVector, meta = {}) {
            const changed = !isSameVector(vector, nextVector);
            vector = nextVector;

            if (meta.isStart && config.onStart) {
                config.onStart(
                    { ...vector },
                    { pointerType: meta.pointerType || null }
                );
                if (destroyed) {
                    return;
                }
            }

            if ((changed || meta.isStart || meta.isEnd) && config.onChange) {
                config.onChange({ ...vector });
                if (destroyed) {
                    return;
                }
            }

            if (meta.isEnd && config.onEnd) {
                config.onEnd({ ...vector });
            }
        }

        function stopLoop() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
            lastFrameTime = null;
        }

        function stepPhysics(dt) {
            const reduced = isReducedMotion();

            if (active) {
                let rawDx = pointerX - originX;
                let rawDy = pointerY - originY;
                let dist = Math.hypot(rawDx, rawDy);

                if (
                    config.dynamicFollow &&
                    dist > FLOATING_JOY_FULL_INPUT_R &&
                    dist > 0
                ) {
                    const ux = rawDx / dist;
                    const uy = rawDy / dist;
                    const desiredAnchor = clampAnchor(
                        pointerX - ux * FLOATING_JOY_FULL_INPUT_R,
                        pointerY - uy * FLOATING_JOY_FULL_INPUT_R,
                        containerWidth,
                        containerHeight
                    );
                    const followAlpha = reduced
                        ? 1
                        : 1 -
                          Math.exp(-FLOATING_JOY_DYNAMIC_FOLLOW_RATE * dt);
                    const nextAnchor = clampAnchor(
                        anchorX + (desiredAnchor.x - anchorX) * followAlpha,
                        anchorY + (desiredAnchor.y - anchorY) * followAlpha,
                        containerWidth,
                        containerHeight
                    );

                    const prevAnchorX = anchorX;
                    const prevAnchorY = anchorY;

                    anchorX = nextAnchor.x;
                    anchorY = nextAnchor.y;
                    baseX = nextAnchor.x;
                    baseY = nextAnchor.y;
                    originX += nextAnchor.x - prevAnchorX;
                    originY += nextAnchor.y - prevAnchorY;

                    knobX -= nextAnchor.x - prevAnchorX;
                    knobY -= nextAnchor.y - prevAnchorY;

                    rawDx = pointerX - originX;
                    rawDy = pointerY - originY;
                    dist = Math.hypot(rawDx, rawDy);

                    const updatedVector = computeVector(rawDx, rawDy, true);
                    if (!isSameVector(vector, updatedVector)) {
                        emitVector(updatedVector);
                        if (destroyed) {
                            return false;
                        }
                    }
                }

                let u = 0;
                let targetX = 0;
                let targetY = 0;

                if (dist > 0) {
                    if (dist <= FLOATING_JOY_FULL_INPUT_R) {
                        targetX = rawDx;
                        targetY = rawDy;
                    } else {
                        u = Math.min(
                            1,
                            (dist - FLOATING_JOY_FULL_INPUT_R) /
                                config.overSpan
                        );
                        const visualDist =
                            FLOATING_JOY_FULL_INPUT_R +
                            FLOATING_JOY_OVER_TRAVEL_MAX *
                                (1 - Math.pow(1 - u, 3));
                        targetX = (rawDx / dist) * visualDist;
                        targetY = (rawDy / dist) * visualDist;
                    }
                }

                const effectiveFollow = Math.max(
                    1,
                    config.followRate * (1 - config.overDampFactor * u)
                );
                const targetKnobScale = reduced ? 1 : 0.95 - 0.05 * u;

                if (reduced) {
                    knobX = targetX;
                    knobY = targetY;
                    knobVelX = 0;
                    knobVelY = 0;
                    carryVelX = 0;
                    carryVelY = 0;
                    knobScale = 1;
                    baseOpacity = 1;
                    baseScale = 1;
                } else {
                    const prevKnobX = knobX;
                    const prevKnobY = knobY;

                    if (carryVelX !== 0 || carryVelY !== 0) {
                        const carryDecay = Math.exp(-effectiveFollow * dt);
                        const carryIntegral =
                            (1 - carryDecay) / effectiveFollow;
                        knobX += carryVelX * carryIntegral;
                        knobY += carryVelY * carryIntegral;
                        carryVelX *= carryDecay;
                        carryVelY *= carryDecay;
                        if (Math.hypot(carryVelX, carryVelY) < 0.5) {
                            carryVelX = 0;
                            carryVelY = 0;
                        }
                    }

                    const followAlpha = 1 - Math.exp(-effectiveFollow * dt);
                    knobX += (targetX - knobX) * followAlpha;
                    knobY += (targetY - knobY) * followAlpha;

                    const clampedDist = Math.hypot(knobX, knobY);
                    if (
                        clampedDist > FLOATING_JOY_HARD_STOP_R &&
                        clampedDist > 0
                    ) {
                        const scale = FLOATING_JOY_HARD_STOP_R / clampedDist;
                        knobX *= scale;
                        knobY *= scale;
                    }

                    if (dt > 1e-4) {
                        const instVx = (knobX - prevKnobX) / dt;
                        const instVy = (knobY - prevKnobY) / dt;
                        const velBlend = 1 - Math.exp(-30 * dt);
                        knobVelX = clampNum(
                            knobVelX + (instVx - knobVelX) * velBlend,
                            -2400,
                            2400
                        );
                        knobVelY = clampNum(
                            knobVelY + (instVy - knobVelY) * velBlend,
                            -2400,
                            2400
                        );
                    }

                    const scaleAlpha = 1 - Math.exp(-22 * dt);
                    knobScale += (targetKnobScale - knobScale) * scaleAlpha;

                    const appearAlpha = 1 - Math.exp(-26 * dt);
                    baseOpacity += (1 - baseOpacity) * appearAlpha;
                    baseScale += (1 - baseScale) * appearAlpha;
                }

                return true;
            }

            const targetOpacity = getTargetIdleOpacity();
            const targetBaseScale = getTargetIdleScale();
            const targetBasePos =
                config.idleMode === "peek"
                    ? getRestPosition(containerWidth, containerHeight)
                    : { x: baseX, y: baseY };

            if (reduced) {
                knobX = 0;
                knobY = 0;
                knobVelX = 0;
                knobVelY = 0;
                carryVelX = 0;
                carryVelY = 0;
                knobScale = 1;
                baseX = targetBasePos.x;
                baseY = targetBasePos.y;
                baseOpacity = targetOpacity;
                baseScale = targetBaseScale;
                return false;
            }

            const subSteps = Math.max(
                1,
                Math.ceil(dt / FLOATING_JOY_PHYSICS_SUBSTEP)
            );
            const h = dt / subSteps;

            for (let step = 0; step < subSteps; step++) {
                const accX =
                    -config.stiffness * knobX - config.damping * knobVelX;
                const accY =
                    -config.stiffness * knobY - config.damping * knobVelY;

                knobVelX += accX * h;
                knobVelY += accY * h;
                knobX += knobVelX * h;
                knobY += knobVelY * h;
            }

            const springDist = Math.hypot(knobX, knobY);
            if (springDist > FLOATING_JOY_HARD_STOP_R && springDist > 0) {
                const s = FLOATING_JOY_HARD_STOP_R / springDist;
                knobX *= s;
                knobY *= s;
            }

            const basePosAlpha = 1 - Math.exp(-4.5 * dt);
            const baseFadeAlpha = 1 - Math.exp(-7 * dt);
            knobScale += (1 - knobScale) * (1 - Math.exp(-18 * dt));
            baseX += (targetBasePos.x - baseX) * basePosAlpha;
            baseY += (targetBasePos.y - baseY) * basePosAlpha;
            baseOpacity += (targetOpacity - baseOpacity) * baseFadeAlpha;
            baseScale += (targetBaseScale - baseScale) * baseFadeAlpha;

            const isKnobSettled =
                Math.hypot(knobX, knobY) < 0.05 &&
                Math.hypot(knobVelX, knobVelY) < 0.5 &&
                Math.abs(knobScale - 1) < 0.001;
            const isBaseSettled =
                Math.hypot(baseX - targetBasePos.x, baseY - targetBasePos.y) <
                    0.05 &&
                Math.abs(baseOpacity - targetOpacity) < 0.002 &&
                Math.abs(baseScale - targetBaseScale) < 0.001;

            if (isKnobSettled && isBaseSettled) {
                knobX = 0;
                knobY = 0;
                knobVelX = 0;
                knobVelY = 0;
                knobScale = 1;
                baseX = targetBasePos.x;
                baseY = targetBasePos.y;
                baseOpacity = targetOpacity;
                baseScale = targetBaseScale;
                return false;
            }

            return true;
        }

        function tick(timestamp) {
            rafId = null;

            if (destroyed) {
                return;
            }

            const deltaSec =
                lastFrameTime === null
                    ? 1 / 60
                    : Math.max(0, (timestamp - lastFrameTime) / 1000);
            lastFrameTime = timestamp;

            const dt = Math.min(FLOATING_JOY_MAX_DT, deltaSec);
            const needsMoreFrames = dt > 0 ? stepPhysics(dt) : true;

            if (destroyed) {
                return;
            }

            if (dt > 0) {
                renderDom();
            }

            if (!destroyed && (active || needsMoreFrames)) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                lastFrameTime = null;
            }
        }

        function ensureLoopRunning() {
            if (destroyed || rafId !== null) {
                return;
            }

            lastFrameTime = null;
            rafId = window.requestAnimationFrame(tick);
        }

        function attachWindowPointerListeners() {
            if (windowPointerAttached) {
                return;
            }
            windowPointerAttached = true;
            window.addEventListener("pointermove", handlePointerMove, {
                passive: false
            });
            window.addEventListener("pointerup", handlePointerEnd);
            window.addEventListener("pointercancel", handlePointerEnd);
        }

        function detachWindowPointerListeners() {
            if (!windowPointerAttached) {
                return;
            }
            windowPointerAttached = false;
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerEnd);
            window.removeEventListener("pointercancel", handlePointerEnd);
        }

        function attachWindowTouchListeners() {
            if (windowTouchAttached) {
                return;
            }
            windowTouchAttached = true;
            window.addEventListener("touchmove", handleTouchMove, {
                passive: false
            });
            window.addEventListener("touchend", handleTouchEnd);
            window.addEventListener("touchcancel", handleTouchEnd);
        }

        function detachWindowTouchListeners() {
            if (!windowTouchAttached) {
                return;
            }
            windowTouchAttached = false;
            window.removeEventListener("touchmove", handleTouchMove);
            window.removeEventListener("touchend", handleTouchEnd);
            window.removeEventListener("touchcancel", handleTouchEnd);
        }

        function releaseActivePointerCapture() {
            if (
                activePointerId !== null &&
                typeof container.hasPointerCapture === "function" &&
                container.hasPointerCapture(activePointerId)
            ) {
                try {
                    container.releasePointerCapture(activePointerId);
                } catch {
                    // 指標已失效時忽略釋放例外。
                }
            }
        }

        function shouldIgnoreTarget(target) {
            if (!config.ignoreSelector || !(target instanceof Element)) {
                return false;
            }
            if (target === container) {
                return false;
            }
            let ignored = null;
            try {
                ignored = target.closest(config.ignoreSelector);
            } catch (error) {
                return false;
            }
            return Boolean(ignored && container.contains(ignored));
        }

        function beginTracking(clientX, clientY, pointerType) {
            const metrics = measureContainer();
            if (metrics.width > 0 && metrics.height > 0) {
                containerWidth = metrics.width;
                containerHeight = metrics.height;
            }

            const localX = clientX - metrics.left;
            const localY = clientY - metrics.top;
            const clamped = clampAnchor(
                localX,
                localY,
                containerWidth,
                containerHeight
            );

            const prevKnobDist = Math.hypot(knobX, knobY);
            const prevVelMag = Math.hypot(knobVelX, knobVelY);
            const isMidReturn =
                baseOpacity > 0.05 && (prevKnobDist > 0.25 || prevVelMag > 1);
            const anchorJumpDist = Math.hypot(
                clamped.x - baseX,
                clamped.y - baseY
            );

            if (
                isMidReturn &&
                !isReducedMotion() &&
                anchorJumpDist <=
                    FLOATING_JOY_HARD_STOP_R + FLOATING_JOY_BASE_RADIUS
            ) {
                let nextKnobX = baseX + knobX - clamped.x;
                let nextKnobY = baseY + knobY - clamped.y;
                const clampedDist = Math.hypot(nextKnobX, nextKnobY);
                if (
                    clampedDist > FLOATING_JOY_HARD_STOP_R &&
                    clampedDist > 0
                ) {
                    const s = FLOATING_JOY_HARD_STOP_R / clampedDist;
                    nextKnobX *= s;
                    nextKnobY *= s;
                }
                knobX = nextKnobX;
                knobY = nextKnobY;
                carryVelX = knobVelX;
                carryVelY = knobVelY;
            } else {
                knobX = 0;
                knobY = 0;
                knobVelX = 0;
                knobVelY = 0;
                carryVelX = 0;
                carryVelY = 0;
            }

            if (baseOpacity <= 0.05 && !isReducedMotion()) {
                baseScale = FLOATING_JOY_HIDDEN_SCALE;
            }

            anchorX = clamped.x;
            anchorY = clamped.y;
            baseX = clamped.x;
            baseY = clamped.y;
            originX = localX;
            originY = localY;
            pointerX = localX;
            pointerY = localY;
            active = true;
            activePointerType = pointerType || null;

            if (isReducedMotion()) {
                baseOpacity = 1;
                baseScale = 1;
                knobScale = 1;
            }

            renderDom();
            emitVector(computeVector(0, 0, true), {
                isStart: true,
                pointerType: activePointerType
            });

            if (!destroyed && active) {
                ensureLoopRunning();
            }
        }

        function updateTrackingPoint(clientX, clientY) {
            const metrics = measureContainer();
            if (metrics.width > 0 && metrics.height > 0) {
                containerWidth = metrics.width;
                containerHeight = metrics.height;
            }

            pointerX = clientX - metrics.left;
            pointerY = clientY - metrics.top;

            const rawDx = pointerX - originX;
            const rawDy = pointerY - originY;
            emitVector(computeVector(rawDx, rawDy, true));

            if (!destroyed && active) {
                ensureLoopRunning();
            }
        }

        function endTracking() {
            const wasActive =
                active ||
                vector.active ||
                vector.x !== 0 ||
                vector.y !== 0 ||
                vector.magnitude !== 0;

            releaseActivePointerCapture();
            activePointerId = null;
            activeTouchId = null;
            activePointerType = null;
            lastHandledMoveEvent = null;
            active = false;
            carryVelX = 0;
            carryVelY = 0;

            detachWindowPointerListeners();
            detachWindowTouchListeners();

            if (wasActive) {
                emitVector(createNeutralVector(), { isEnd: true });
            } else {
                vector = createNeutralVector();
            }

            if (destroyed) {
                return;
            }

            if (isReducedMotion()) {
                knobX = 0;
                knobY = 0;
                knobVelX = 0;
                knobVelY = 0;
                knobScale = 1;
                if (config.idleMode === "peek") {
                    const rest = getRestPosition(
                        containerWidth,
                        containerHeight
                    );
                    baseX = rest.x;
                    baseY = rest.y;
                }
                baseOpacity = getTargetIdleOpacity();
                baseScale = getTargetIdleScale();
                renderDom();
                stopLoop();
            } else {
                ensureLoopRunning();
            }
        }

        function reset() {
            if (destroyed) {
                return;
            }

            const wasActive =
                active ||
                vector.active ||
                vector.x !== 0 ||
                vector.y !== 0 ||
                vector.magnitude !== 0;

            releaseActivePointerCapture();
            activePointerId = null;
            activeTouchId = null;
            activePointerType = null;
            lastHandledMoveEvent = null;
            active = false;
            stopLoop();

            detachWindowPointerListeners();
            detachWindowTouchListeners();

            knobX = 0;
            knobY = 0;
            knobVelX = 0;
            knobVelY = 0;
            carryVelX = 0;
            carryVelY = 0;
            knobScale = 1;

            const metrics = measureContainer();
            if (metrics.width > 0 && metrics.height > 0) {
                containerWidth = metrics.width;
                containerHeight = metrics.height;
            }

            const rest = getRestPosition(containerWidth, containerHeight);
            anchorX = rest.x;
            anchorY = rest.y;
            originX = rest.x;
            originY = rest.y;
            pointerX = rest.x;
            pointerY = rest.y;
            baseX = rest.x;
            baseY = rest.y;
            baseOpacity = getTargetIdleOpacity();
            baseScale = getTargetIdleScale();
            renderDom();

            if (wasActive) {
                emitVector(createNeutralVector(), { isEnd: true });
            } else {
                vector = createNeutralVector();
            }
        }

        function handlePointerDown(event) {
            if (destroyed || !enabled || activePointerId !== null) {
                return;
            }

            if (
                !isPointerAllowed(event, config.allowedPointerTypes) ||
                !isPrimaryButton(event) ||
                shouldIgnoreTarget(event.target)
            ) {
                return;
            }

            if (event.cancelable) {
                event.preventDefault();
            }

            activePointerId = event.pointerId;
            attachWindowPointerListeners();

            try {
                container.setPointerCapture(event.pointerId);
            } catch {
                // 合成事件或不支援指標捕獲的環境改由 window 監聽器維持追蹤。
            }

            beginTracking(
                event.clientX,
                event.clientY,
                event.pointerType || "mouse"
            );
        }

        function handlePointerMove(event) {
            if (event === lastHandledMoveEvent) {
                return;
            }

            if (
                activePointerId === null ||
                event.pointerId !== activePointerId
            ) {
                return;
            }

            lastHandledMoveEvent = event;

            if (event.cancelable) {
                event.preventDefault();
            }

            if (destroyed || !enabled) {
                reset();
                return;
            }

            updateTrackingPoint(event.clientX, event.clientY);
        }

        function handlePointerEnd(event) {
            if (
                activePointerId === null ||
                event.pointerId !== activePointerId
            ) {
                return;
            }

            endTracking();
        }

        function handleTouchStart(event) {
            if (destroyed || !enabled || activeTouchId !== null) {
                return;
            }

            if (
                config.allowedPointerTypes &&
                !config.allowedPointerTypes.includes("touch")
            ) {
                return;
            }

            if (shouldIgnoreTarget(event.target)) {
                return;
            }

            const touch = event.changedTouches && event.changedTouches[0];
            if (!touch) {
                return;
            }

            if (event.cancelable) {
                event.preventDefault();
            }

            activeTouchId = touch.identifier;
            attachWindowTouchListeners();
            beginTracking(touch.clientX, touch.clientY, "touch");
        }

        function handleTouchMove(event) {
            if (event === lastHandledMoveEvent || activeTouchId === null) {
                return;
            }

            const touch = findTouchById(event.changedTouches, activeTouchId);
            if (!touch) {
                return;
            }

            lastHandledMoveEvent = event;

            if (event.cancelable) {
                event.preventDefault();
            }

            if (destroyed || !enabled) {
                reset();
                return;
            }

            updateTrackingPoint(touch.clientX, touch.clientY);
        }

        function handleTouchEnd(event) {
            if (activeTouchId === null) {
                return;
            }

            const touch = findTouchById(event.changedTouches, activeTouchId);
            if (!touch) {
                return;
            }

            endTracking();
        }

        function handleContextMenu(event) {
            if (destroyed || !enabled || shouldIgnoreTarget(event.target)) {
                return;
            }
            event.preventDefault();
        }

        function handleWindowBlur() {
            if (active || activePointerId !== null || activeTouchId !== null) {
                endTracking();
            }
        }

        function handleVisibilityChange() {
            if (
                document.hidden &&
                (active || activePointerId !== null || activeTouchId !== null)
            ) {
                endTracking();
            }
        }

        function handleResize() {
            if (destroyed) {
                return;
            }

            const metrics = measureContainer();
            if (metrics.width <= 0 || metrics.height <= 0) {
                return;
            }

            containerWidth = metrics.width;
            containerHeight = metrics.height;

            if (active) {
                const clamped = clampAnchor(
                    anchorX,
                    anchorY,
                    containerWidth,
                    containerHeight
                );
                anchorX = clamped.x;
                anchorY = clamped.y;
                baseX = clamped.x;
                baseY = clamped.y;
                renderDom();
            } else if (config.idleMode === "peek" && rafId === null) {
                const rest = getRestPosition(containerWidth, containerHeight);
                baseX = rest.x;
                baseY = rest.y;
                anchorX = rest.x;
                anchorY = rest.y;
                renderDom();
            }
        }

        let resizeObserver = null;
        if (typeof ResizeObserver === "function") {
            resizeObserver = new ResizeObserver(handleResize);
            resizeObserver.observe(container);
        }

        if (usePointer) {
            container.addEventListener("pointerdown", handlePointerDown, {
                passive: false
            });
            container.addEventListener("pointermove", handlePointerMove, {
                passive: false
            });
            container.addEventListener("pointerup", handlePointerEnd);
            container.addEventListener("pointercancel", handlePointerEnd);
            container.addEventListener("lostpointercapture", handlePointerEnd);
        } else {
            container.addEventListener("touchstart", handleTouchStart, {
                passive: false
            });
            container.addEventListener("touchmove", handleTouchMove, {
                passive: false
            });
            container.addEventListener("touchend", handleTouchEnd);
            container.addEventListener("touchcancel", handleTouchEnd);
        }

        container.addEventListener("contextmenu", handleContextMenu);
        window.addEventListener("blur", handleWindowBlur);
        window.addEventListener("resize", handleResize);
        document.addEventListener("visibilitychange", handleVisibilityChange);

        applyEnabledClass();
        renderDom();

        function setOptions(partialOptions) {
            if (destroyed || !partialOptions || typeof partialOptions !== "object") {
                return;
            }

            const previousEnabled = enabled;
            applyOptions(partialOptions, false);
            applyEnabledClass();

            if (!enabled && previousEnabled) {
                reset();
                return;
            }

            if (active) {
                emitVector(
                    computeVector(pointerX - originX, pointerY - originY, true)
                );
                if (!destroyed && active) {
                    ensureLoopRunning();
                }
            } else {
                const metrics = measureContainer();
                if (metrics.width > 0 && metrics.height > 0) {
                    containerWidth = metrics.width;
                    containerHeight = metrics.height;
                }

                if (isReducedMotion()) {
                    if (config.idleMode === "peek") {
                        const rest = getRestPosition(
                            containerWidth,
                            containerHeight
                        );
                        baseX = rest.x;
                        baseY = rest.y;
                    }
                    baseOpacity = getTargetIdleOpacity();
                    baseScale = getTargetIdleScale();
                    renderDom();
                } else {
                    ensureLoopRunning();
                }
            }
        }

        function setEnabled(nextEnabled) {
            if (destroyed) {
                return;
            }

            enabled = Boolean(nextEnabled);
            applyEnabledClass();

            if (!enabled) {
                reset();
            } else if (!active) {
                if (isReducedMotion()) {
                    baseOpacity = getTargetIdleOpacity();
                    renderDom();
                } else {
                    ensureLoopRunning();
                }
            }
        }

        function isEnabled() {
            return !destroyed && enabled;
        }

        function getVector() {
            return { ...vector };
        }

        function destroy() {
            if (destroyed) {
                return;
            }

            enabled = false;
            reset();
            destroyed = true;
            stopLoop();

            if (usePointer) {
                container.removeEventListener("pointerdown", handlePointerDown);
                container.removeEventListener("pointermove", handlePointerMove);
                container.removeEventListener("pointerup", handlePointerEnd);
                container.removeEventListener(
                    "pointercancel",
                    handlePointerEnd
                );
                container.removeEventListener(
                    "lostpointercapture",
                    handlePointerEnd
                );
            } else {
                container.removeEventListener("touchstart", handleTouchStart);
                container.removeEventListener("touchmove", handleTouchMove);
                container.removeEventListener("touchend", handleTouchEnd);
                container.removeEventListener("touchcancel", handleTouchEnd);
            }

            container.removeEventListener("contextmenu", handleContextMenu);
            window.removeEventListener("blur", handleWindowBlur);
            window.removeEventListener("resize", handleResize);
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }

            if (baseEl.parentNode) {
                baseEl.parentNode.removeChild(baseEl);
            }

            if (addedHostClass) {
                container.classList.remove("ma-floating-joy-host");
            }

            if (addedPositionClass) {
                container.classList.remove("ma-floating-joy-host--positioned");
            }
        }

        return {
            element: baseEl,
            getVector,
            setOptions,
            reset,
            isEnabled,
            setEnabled,
            destroy
        };
    }

    return {
        setupHiDPICanvas,
        createSwipeDetector,
        createVirtualDpad,
        createGameLoop,
        createFloatingJoystick,
        normalizeKeyboardKey
    };
})();

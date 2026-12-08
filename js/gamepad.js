/**
 * Honeycat Arcade
 * Gamepad Manager
 *
 * 提供標準瀏覽器 Gamepad API 封裝層（暴露為 `window.MiniArcadeGamepad`，
 * 並透過遊戲 `launch(container, api)` 的 `api.gamepad` 透傳）：
 * - 未連接手把或無任何訂閱者時，不啟動 `requestAnimationFrame` 背景輪詢（零開銷）。
 * - 僅於偵測到已連線手把（或 `gamepadconnected` 事件發生）且有有效訂閱者時啟動輪詢。
 * - 當所有手把斷線（`gamepaddisconnected`）或所有訂閱者皆取消訂閱時立即停止輪詢。
 * - 提供類比搖桿死區處理、方向輸入整合與標準按鈕正規化。
 */

window.MiniArcadeGamepad = (() => {
    const DEFAULT_DEADZONE = 0.18;
    const DIRECTION_THRESHOLD = 0.5;

    /**
     * 依標準 W3C Gamepad 對應表的按鈕索引與語意名稱對照。
     */
    const STANDARD_BUTTON_NAMES = [
        "a",
        "b",
        "x",
        "y",
        "lb",
        "rb",
        "lt",
        "rt",
        "back",
        "start",
        "ls",
        "rs",
        "dpadUp",
        "dpadDown",
        "dpadLeft",
        "dpadRight",
        "home"
    ];

    const subscribers = new Set();
    const connectionListeners = new Set();
    const fallbackPadsByIndex = new Map();

    let rafId = null;
    let listenersAttached = false;

    /**
     * 檢查目前執行環境是否支援標準 Gamepad API。
     *
     * @returns {boolean}
     */
    function isSupported() {
        return (
            typeof navigator !== "undefined" &&
            typeof navigator.getGamepads === "function"
        );
    }

    /**
     * 目前是否正在執行 `requestAnimationFrame` 手把輪詢迴圈。
     *
     * @returns {boolean}
     */
    function isPolling() {
        return rafId !== null;
    }

    function normalizeZero(value) {
        return value === 0 ? 0 : value;
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function resolveDeadzone(deadzoneOption) {
        if (
            typeof deadzoneOption === "number" &&
            Number.isFinite(deadzoneOption) &&
            deadzoneOption >= 0 &&
            deadzoneOption < 0.99
        ) {
            return deadzoneOption;
        }

        return DEFAULT_DEADZONE;
    }

    /**
     * 套用類比搖桿死區並線性重新映射有效區間至 `[-1, 1]`。
     *
     * @param {number} value - 原始軸向數值。
     * @param {number} deadzone - 死區半徑（`0 <= deadzone < 0.99`）。
     * @returns {number}
     */
    function applyDeadzone(value, deadzone) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return 0;
        }

        const clamped = clamp(value, -1, 1);
        const abs = Math.abs(clamped);

        if (abs <= deadzone) {
            return 0;
        }

        const rescaled = (abs - deadzone) / (1 - deadzone);
        return normalizeZero(clamped < 0 ? -rescaled : rescaled);
    }

    function readRawButton(buttonsList, buttonIndex) {
        const entry = buttonsList ? buttonsList[buttonIndex] : undefined;

        if (typeof entry === "number" && Number.isFinite(entry)) {
            const value = clamp(entry, 0, 1);
            return {
                pressed: value > 0.5,
                touched: value > 0,
                value
            };
        }

        if (entry && typeof entry === "object") {
            const rawValue =
                typeof entry.value === "number" && Number.isFinite(entry.value)
                    ? clamp(entry.value, 0, 1)
                    : entry.pressed
                        ? 1
                        : 0;
            const pressed = Boolean(entry.pressed) || rawValue > 0.5;
            const touched = Boolean(entry.touched) || pressed;

            return {
                pressed,
                touched,
                value: rawValue
            };
        }

        return {
            pressed: false,
            touched: false,
            value: 0
        };
    }

    function readNativeGamepads() {
        if (!isSupported()) {
            return [];
        }

        try {
            const list = navigator.getGamepads();
            return list ? Array.from(list) : [];
        } catch {
            return [];
        }
    }

    function isPadConnected(pad) {
        return Boolean(pad && typeof pad === "object" && pad.connected !== false);
    }

    function getConnectedPads() {
        const nativeList = readNativeGamepads();
        const padsByIndex = new Map();

        nativeList.forEach((pad, slotIndex) => {
            if (!isPadConnected(pad)) {
                return;
            }

            const resolvedIndex =
                typeof pad.index === "number" && Number.isInteger(pad.index)
                    ? pad.index
                    : slotIndex;

            padsByIndex.set(resolvedIndex, {
                pad,
                index: resolvedIndex
            });
        });

        fallbackPadsByIndex.forEach((pad, padIndex) => {
            if (!padsByIndex.has(padIndex) && isPadConnected(pad)) {
                padsByIndex.set(padIndex, {
                    pad,
                    index: padIndex
                });
            }
        });

        return Array.from(padsByIndex.values()).sort(
            (first, second) => first.index - second.index
        );
    }

    /**
     * 取得目前偵測到的已連線手把數量。
     *
     * @returns {number}
     */
    function getConnectedCount() {
        return getConnectedPads().length;
    }

    function normalizePadState(pad, resolvedIndex, options = {}) {
        const deadzone = resolveDeadzone(
            options && typeof options === "object" ? options.deadzone : undefined
        );
        const rawAxes =
            pad.axes && typeof pad.axes.length === "number"
                ? Array.from(pad.axes, value =>
                    typeof value === "number" && Number.isFinite(value)
                        ? value
                        : 0
                )
                : [];

        const leftX = applyDeadzone(rawAxes[0] ?? 0, deadzone);
        const leftY = applyDeadzone(rawAxes[1] ?? 0, deadzone);
        const rightX = applyDeadzone(rawAxes[2] ?? 0, deadzone);
        const rightY = applyDeadzone(rawAxes[3] ?? 0, deadzone);

        const rawButtonsSource =
            pad.buttons && typeof pad.buttons.length === "number"
                ? pad.buttons
                : [];
        const totalButtons = Math.max(
            STANDARD_BUTTON_NAMES.length,
            rawButtonsSource.length
        );
        const rawButtons = [];

        for (let i = 0; i < totalButtons; i++) {
            rawButtons.push(readRawButton(rawButtonsSource, i));
        }

        const buttons = {
            raw: rawButtons
        };

        STANDARD_BUTTON_NAMES.forEach((name, buttonIndex) => {
            buttons[name] = rawButtons[buttonIndex].pressed;
        });

        const dpad = {
            up: buttons.dpadUp,
            down: buttons.dpadDown,
            left: buttons.dpadLeft,
            right: buttons.dpadRight
        };

        const directions = {
            up: dpad.up || leftY <= -DIRECTION_THRESHOLD,
            down: dpad.down || leftY >= DIRECTION_THRESHOLD,
            left: dpad.left || leftX <= -DIRECTION_THRESHOLD,
            right: dpad.right || leftX >= DIRECTION_THRESHOLD
        };

        return {
            index: resolvedIndex,
            id: typeof pad.id === "string" ? pad.id : "",
            mapping: typeof pad.mapping === "string" ? pad.mapping : "",
            connected: true,
            timestamp:
                typeof pad.timestamp === "number" &&
                Number.isFinite(pad.timestamp)
                    ? pad.timestamp
                    : 0,
            axes: {
                leftX,
                leftY,
                rightX,
                rightY,
                raw: rawAxes
            },
            triggers: {
                left: rawButtons[6].value,
                right: rawButtons[7].value
            },
            buttons,
            dpad,
            directions
        };
    }

    /**
     * 讀取並正規化指定索引手把的目前輸入狀態；未連線或不支援時回傳 `null`。
     *
     * @param {number} [index=0] - 手把索引。
     * @param {Object} [options] - 選用設定。
     * @param {number} [options.deadzone=0.18] - 類比搖桿死區比例（`0` ~ `0.99`）。
     * @returns {{
     *   index: number,
     *   id: string,
     *   mapping: string,
     *   connected: boolean,
     *   timestamp: number,
     *   axes: { leftX: number, leftY: number, rightX: number, rightY: number, raw: number[] },
     *   triggers: { left: number, right: number },
     *   buttons: {
     *     a: boolean, b: boolean, x: boolean, y: boolean,
     *     lb: boolean, rb: boolean, lt: boolean, rt: boolean,
     *     back: boolean, start: boolean, ls: boolean, rs: boolean,
     *     dpadUp: boolean, dpadDown: boolean, dpadLeft: boolean, dpadRight: boolean,
     *     home: boolean,
     *     raw: Array<{ pressed: boolean, touched: boolean, value: number }>
     *   },
     *   dpad: { up: boolean, down: boolean, left: boolean, right: boolean },
     *   directions: { up: boolean, down: boolean, left: boolean, right: boolean }
     * }|null}
     */
    function getState(index = 0, options = {}) {
        if (!isSupported()) {
            return null;
        }

        const targetIndex =
            typeof index === "number" && Number.isInteger(index) && index >= 0
                ? index
                : 0;

        const connectedPads = getConnectedPads();
        const match = connectedPads.find(entry => entry.index === targetIndex);

        if (!match) {
            return null;
        }

        return normalizePadState(match.pad, match.index, options);
    }

    function shouldPoll() {
        return (
            isSupported() &&
            subscribers.size > 0 &&
            getConnectedCount() > 0
        );
    }

    function stopPolling() {
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function pollFrame() {
        rafId = null;

        if (!shouldPoll()) {
            return;
        }

        const connectedPads = getConnectedPads();

        if (connectedPads.length === 0) {
            return;
        }

        const subscriberSnapshot = Array.from(subscribers);

        subscriberSnapshot.forEach(entry => {
            if (!subscribers.has(entry)) {
                return;
            }

            const allStates = connectedPads.map(item =>
                normalizePadState(item.pad, item.index, entry.options)
            );
            const preferredIndex = entry.options.index;
            const primaryState =
                typeof preferredIndex === "number"
                    ? allStates.find(state => state.index === preferredIndex) ||
                      null
                    : allStates[0] || null;

            try {
                entry.callback(primaryState, allStates);
            } catch (error) {
                console.error(
                    "Honeycat Arcade：手把訂閱回呼發生錯誤。",
                    error
                );
            }
        });

        if (shouldPoll()) {
            rafId = window.requestAnimationFrame(pollFrame);
        }
    }

    function startPollingIfNeeded() {
        if (rafId !== null || !shouldPoll()) {
            return;
        }

        if (typeof window.requestAnimationFrame !== "function") {
            return;
        }

        rafId = window.requestAnimationFrame(pollFrame);
    }

    function syncPollingState() {
        if (shouldPoll()) {
            startPollingIfNeeded();
        } else {
            stopPolling();
        }
    }

    function notifyConnectionChange(connected, event) {
        const eventPad = event && event.gamepad ? event.gamepad : null;
        const padIndex =
            eventPad && typeof eventPad.index === "number"
                ? eventPad.index
                : 0;
        const payload = {
            type: connected ? "connected" : "disconnected",
            connected,
            index: padIndex,
            gamepad: connected
                ? getState(padIndex) || eventPad || null
                : eventPad || null,
            connectedCount: getConnectedCount(),
            event: event || null
        };

        Array.from(connectionListeners).forEach(listener => {
            if (!connectionListeners.has(listener)) {
                return;
            }

            try {
                listener(payload);
            } catch (error) {
                console.error(
                    "Honeycat Arcade：手把連線事件回呼發生錯誤。",
                    error
                );
            }
        });
    }

    function handleGamepadConnected(event) {
        const eventPad = event && event.gamepad ? event.gamepad : null;

        if (eventPad && isPadConnected(eventPad)) {
            const padIndex =
                typeof eventPad.index === "number" &&
                Number.isInteger(eventPad.index)
                    ? eventPad.index
                    : 0;
            const nativeList = readNativeGamepads();
            const existsInNative = nativeList.some(
                (pad, slotIndex) =>
                    isPadConnected(pad) &&
                    (typeof pad.index === "number" ? pad.index : slotIndex) ===
                        padIndex
            );

            if (!existsInNative) {
                fallbackPadsByIndex.set(padIndex, eventPad);
            }
        }

        syncPollingState();
        notifyConnectionChange(true, event);
    }

    function handleGamepadDisconnected(event) {
        const eventPad = event && event.gamepad ? event.gamepad : null;

        if (eventPad && typeof eventPad.index === "number") {
            fallbackPadsByIndex.delete(eventPad.index);
        } else if (
            readNativeGamepads().filter(isPadConnected).length === 0
        ) {
            fallbackPadsByIndex.clear();
        }

        syncPollingState();
        notifyConnectionChange(false, event);
    }

    function attachWindowListeners() {
        if (listenersAttached || typeof window === "undefined") {
            return;
        }

        listenersAttached = true;
        window.addEventListener("gamepadconnected", handleGamepadConnected);
        window.addEventListener(
            "gamepaddisconnected",
            handleGamepadDisconnected
        );
    }

    /**
     * 訂閱每幀手把輸入狀態更新。若目前尚未連接手把，不會啟動輪詢；
     * 當偵測到手把連線時才會啟動 `requestAnimationFrame`，並在所有訂閱者取消或手把全數斷線時停止。
     *
     * @param {(state: ReturnType<typeof getState>, allStates: Array<NonNullable<ReturnType<typeof getState>>>) => void} callback - 每幀接收正規化狀態的回呼函式。
     * @param {Object} [options] - 選用設定。
     * @param {number} [options.index] - 指定欲優先接收的手把索引；省略時使用第一個已連線手把。
     * @param {number} [options.deadzone=0.18] - 類比搖桿死區比例。
     * @returns {() => void} 取消訂閱函式。
     */
    function subscribe(callback, options = {}) {
        if (typeof callback !== "function") {
            throw new TypeError(
                "MiniArcadeGamepad.subscribe: callback 必須為函式。"
            );
        }

        attachWindowListeners();

        const safeOptions =
            options && typeof options === "object" ? { ...options } : {};
        const entry = {
            callback,
            options: safeOptions
        };

        subscribers.add(entry);
        syncPollingState();

        let unsubscribed = false;

        return () => {
            if (unsubscribed) {
                return;
            }

            unsubscribed = true;
            subscribers.delete(entry);
            syncPollingState();
        };
    }

    /**
     * 監聽手把連線與斷線事件（`gamepadconnected` / `gamepaddisconnected`）。
     *
     * @param {(info: {
     *   type: "connected" | "disconnected",
     *   connected: boolean,
     *   index: number,
     *   gamepad: Object|null,
     *   connectedCount: number,
     *   event: Event|null
     * }) => void} callback - 連線狀態變化回呼函式。
     * @returns {() => void} 取消監聽函式。
     */
    function onConnectionChange(callback) {
        if (typeof callback !== "function") {
            throw new TypeError(
                "MiniArcadeGamepad.onConnectionChange: callback 必須為函式。"
            );
        }

        attachWindowListeners();
        connectionListeners.add(callback);

        let unsubscribed = false;

        return () => {
            if (unsubscribed) {
                return;
            }

            unsubscribed = true;
            connectionListeners.delete(callback);
        };
    }

    attachWindowListeners();

    return {
        isSupported,
        isPolling,
        getConnectedCount,
        getState,
        subscribe,
        onConnectionChange
    };
})();

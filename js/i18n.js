/**
 * Honeycat Arcade
 * Internationalization (i18n) Manager
 *
 * 提供離線雙語支援（zh-Hant / en）：
 * - 透過 data-i18n / data-i18n-placeholder / data-i18n-title / data-i18n-aria-label 即時切換介面文案
 * - 同步更新 <html lang="..."> 並透過 MiniArcadeStorage 持久化
 * - 提供 t(key, params) 查詢與 onChange(listener) 訂閱機制
 */

window.MiniArcadeI18n = (() => {
    const LANGUAGE_SETTING = "language";
    const DEFAULT_LANGUAGE = "zh-Hant";
    const SUPPORTED_LANGUAGES = ["zh-Hant", "en"];

    const MESSAGES = {
        "zh-Hant": {
            "brand.tagline": "Simple games. Offline fun.",
            "header.stats": "歷史統計",
            "header.settings": "設定",
            "header.muteOn": "關閉音效",
            "header.muteOff": "開啟音效",
            "header.theme": "切換主題",
            "header.themeToLight": "切換為淺色模式",
            "header.themeToDark": "切換為深色模式",
            "header.fullscreen": "全螢幕",

            "hero.eyebrow": "OFFLINE GAME COLLECTION",
            "hero.subtitle": "一個可以完全離線遊玩的個人小遊戲平台。",
            "hero.continue": "繼續遊玩",
            "hero.continueGame": "繼續遊玩：{name}",
            "hero.random": "隨機開玩",

            "library.label": "GAME LIBRARY",
            "library.title": "所有遊戲",
            "library.count": "{count} 款遊戲",
            "library.countFiltered": "顯示 {shown} / {total} 款遊戲",
            "library.sort": "排序",
            "library.sort.recent": "最近遊玩",
            "library.sort.name": "名稱",
            "library.sort.category": "類別",
            "library.sortDirectionAria": "切換排序方向",
            "library.sortDir.recent.desc": "↓ 最新優先",
            "library.sortDir.recent.asc": "↑ 最舊優先",
            "library.sortDir.name.asc": "↑ A → Z",
            "library.sortDir.name.desc": "↓ Z → A",
            "library.sortDir.category.asc": "↑ A → Z",
            "library.sortDir.category.desc": "↓ Z → A",
            "library.searchAria": "搜尋遊戲",
            "library.searchPlaceholder": "搜尋遊戲名稱、介紹或類別…",
            "library.clearSearch": "清除搜尋",
            "library.filterGroupAria": "遊戲分類篩選",
            "library.filter.all": "全部",
            "library.filter.favorites": "收藏",
            "library.emptyTitle": "找不到符合條件的遊戲",
            "library.emptyMessage": "試試其他關鍵字，或切換回全部遊戲分類。",
            "library.emptyFavoritesTitle": "還沒有收藏任何遊戲",
            "library.emptyFavoritesMessage": "點擊遊戲卡片右上角的星號，即可將喜歡的遊戲置頂收藏。",
            "library.resetFilters": "重置篩選",
            "library.card.best": "最高分",
            "library.card.plays": "遊玩",
            "library.card.playsUnit": "{count} 次",
            "library.card.lastPlayed": "上次遊玩",
            "library.card.neverPlayed": "尚未遊玩",
            "library.card.play": "開始遊玩",
            "library.favoriteAdd": "收藏 {name}",
            "library.favoriteRemove": "取消收藏 {name}",
            "library.relative.justNow": "剛剛",
            "library.relative.minutesAgo": "{count} 分鐘前",
            "library.relative.hoursAgo": "{count} 小時前",
            "library.relative.daysAgo": "{count} 天前",

            "category.Arcade": "街機",
            "category.Puzzle": "益智",
            "category.Action": "動作",
            "category.Sports": "運動",

            "game.backToLibrary": "← 遊戲庫",
            "game.score": "分數 {score}",
            "game.newBest": "新紀錄！",
            "game.copyLink": "複製連結",
            "game.pause": "暫停",
            "game.fullscreen": "全螢幕",
            "game.dismissStatusAria": "關閉操作提示",
            "game.dismissStatusTitle": "關閉提示",
            "game.instructions": "📖 遊戲說明",
            "game.restart": "↻ 重新開始",
            "game.status.autoPaused": "已自動暫停，隨時可繼續遊玩。",
            "game.status.copySuccess": "已複製遊戲連結",
            "game.status.copyFailed": "複製失敗，請從網址列手動複製連結",
            "game.status.invalidAction": "操作不太順利嗎？點擊「遊戲說明」查看操作方式。",
            "game.loading": "正在載入「{name}」…",
            "game.loadErrorTitle": "無法載入遊戲模組",
            "game.loadErrorDesc": "載入「{name}」時發生錯誤，請檢查連線或重試。",
            "game.retryLoad": "重試載入",

            "instructions.title": "遊戲說明",
            "instructions.close": "關閉遊戲說明",

            "stats.title": "歷史統計",
            "stats.close": "關閉歷史統計",
            "stats.selectGameAria": "選擇遊戲",
            "stats.metric.best": "最高分",
            "stats.metric.average": "平均分",
            "stats.metric.plays": "遊玩次數",
            "stats.metric.lastPlayed": "最後遊玩",
            "stats.neverPlayed": "尚未遊玩",
            "stats.chart.title": "分數趨勢",
            "stats.chart.subtitle": "最近 20 場（由舊到新）",
            "stats.chart.empty": "尚未有「{name}」的分數紀錄，完成一場遊戲後即可查看趨勢折線圖。",
            "stats.chart.aria": "{name} 最近 {count} 場分數趨勢，最高分 {max}",
            "stats.chart.pointTitle": "第 {index} 場：{score} 分（{date}）",
            "stats.chart.singleHint": "再多玩幾場即可形成分數趨勢折線",
            "stats.history.title": "最近紀錄",
            "stats.history.subtitle": "最多顯示最近 20 筆",
            "stats.history.empty": "目前尚無歷史紀錄。",
            "stats.history.bestBadge": "個人最佳",
            "stats.history.scoreUnit": "{score} 分",
            "stats.danger.title": "資料管理",
            "stats.danger.description": "清除後的分數、歷史統計或平台偏好設定無法復原。",
            "stats.danger.resetSingle": "重置此遊戲紀錄",
            "stats.danger.resetAll": "全部重置",
            "stats.danger.confirm": "確認清除",
            "stats.danger.cancel": "取消",
            "stats.danger.confirmSingle": "確定要清除「{name}」的最高分、遊玩次數與歷史紀錄嗎？此操作無法復原。",
            "stats.danger.confirmAll": "確定要清除所有遊戲紀錄、收藏清單與平台設定嗎？此操作無法復原。",
            "stats.danger.feedbackSingle": "已清除「{name}」的紀錄。",
            "stats.danger.feedbackAll": "已清除全部遊戲紀錄、收藏與平台設定。",

            "settings.title": "設定",
            "settings.close": "關閉設定",
            "settings.section.appearance": "外觀與動態",
            "settings.theme.label": "主題模式",
            "settings.theme.desc": "可自動跟隨系統外觀，或固定使用淺色／深色介面。",
            "settings.theme.system": "跟隨系統",
            "settings.theme.light": "淺色",
            "settings.theme.dark": "深色",
            "settings.motion.label": "減少動態效果",
            "settings.motion.desc": "停用慶祝粒子與非必要過場動畫。",
            "settings.section.audio": "音效",
            "settings.audio.muteLabel": "平台音效",
            "settings.audio.muteDesc": "控制按鈕、破紀錄與遊戲事件合成音效。",
            "settings.audio.volumeLabel": "音量",
            "settings.audio.unsupported": "目前瀏覽器環境不支援 Web Audio 音效。",
            "settings.section.language": "語言",
            "settings.language.label": "介面語言",
            "settings.language.desc": "即時切換平台介面文案與日期格式。",
            "settings.language.zhHant": "繁體中文",
            "settings.language.en": "English",
            "settings.section.data": "備份與資料管理",
            "settings.backup.label": "JSON 存檔備份",
            "settings.backup.desc": "匯出所有遊戲最高分、歷史紀錄、收藏與平台偏好，或從 JSON 備份檔還原。",
            "settings.backup.export": "匯出備份",
            "settings.backup.import": "匯入還原",
            "settings.backup.exportSuccess": "已匯出備份檔（共 {count} 項資料）。",
            "settings.backup.importSuccess": "已成功還原備份（共 {count} 項資料）。",
            "settings.backup.importError": "匯入失敗：{reason}",
            "settings.backup.readError": "無法讀取選取的檔案，請確認檔案可正常存取。",
            "settings.data.manageLabel": "統計與紀錄重置",
            "settings.data.manageDesc": "查看各款遊戲趨勢圖表，或重置單一／全部紀錄。",
            "settings.data.openStats": "開啟歷史統計",

            "backup.error.INVALID_JSON": "檔案不是有效的 JSON 格式。",
            "backup.error.INVALID_FORMAT": "備份資料格式無效。",
            "backup.error.UNSUPPORTED_SCHEMA": "不是相容的 Honeycat Arcade 備份檔。",
            "backup.error.INVALID_DATA": "備份缺少有效的 data 欄位。",
            "backup.error.TOO_MANY_KEYS": "備份項目數量超過上限。",
            "backup.error.INVALID_KEY": "備份包含不受支援的儲存鍵。",
            "backup.error.INVALID_VALUE": "備份包含無效的值格式。",
            "backup.error.INVALID_STATS_DATA": "備份包含損毀的遊戲統計資料。",
            "backup.error.INVALID_TIMESTAMP": "備份包含無效的時間戳記。",
            "backup.error.INVALID_FAVORITES": "備份包含無效的收藏清單。",
            "backup.error.INVALID_BEST_SCORE": "備份包含無效的最高分資料。",
            "backup.error.INVALID_HISTORY": "備份包含無效的歷史紀錄。",

            "footer.aria": "頁尾",
            "footer.navAria": "頁尾導覽",
            "footer.visit": "前往",
            "footer.personalSite": "個人網站",
            "footer.suggestion": "建議與問題回報",
            "footer.about": "關於",
            "footer.projectIntro": "專案介紹",
            "footer.github": "本專案 GitHub",

            "header.achievements": "成就勳章",
            "daily.eyebrow": "DAILY CHALLENGE",
            "daily.title": "今日挑戰",
            "daily.heading": "今日挑戰：{name}",
            "daily.target": "目標分數：{score} 分",
            "daily.status.pending": "進行中",
            "daily.status.completed": "今日已完成",
            "daily.streak": "連續 {count} 天",
            "daily.bestStreak": "最佳連勝 {count} 天",
            "daily.cta.play": "挑戰今日目標",
            "daily.cta.replay": "再玩一次",

            "achievements.title": "成就勳章",
            "achievements.close": "關閉成就勳章",
            "achievements.summary": "已解鎖 {unlocked} / {total} 項成就（{percent}%）",
            "achievements.status.unlocked": "已解鎖",
            "achievements.status.locked": "進度 {current} / {target}",
            "achievements.unlockedAt": "解鎖於 {date}",
            "achievements.toast.unlocked": "成就解鎖",
            "achievements.item.firstGame.title": "初試啼聲",
            "achievements.item.firstGame.desc": "完成你的第一場小遊戲。",
            "achievements.item.explorer3.title": "街機探險家",
            "achievements.item.explorer3.desc": "體驗至少 3 款不同遊戲。",
            "achievements.item.allRounder.title": "全制霸玩家",
            "achievements.item.allRounder.desc": "玩過平台全部 7 款遊戲。",
            "achievements.item.dedicated10.title": "常客玩家",
            "achievements.item.dedicated10.desc": "累積遊玩達 10 場遊戲。",
            "achievements.item.curator.title": "收藏達人",
            "achievements.item.curator.desc": "將至少 3 款遊戲加入收藏。",
            "achievements.item.scoreHunter.title": "破百新星",
            "achievements.item.scoreHunter.desc": "在任一款遊戲單場達到 100 分以上。",
            "achievements.item.snakeMaster.title": "貪吃蛇達人",
            "achievements.item.snakeMaster.desc": "貪吃蛇單場達到 150 分以上。",
            "achievements.item.puzzle2048.title": "數字鍊金師",
            "achievements.item.puzzle2048.desc": "2048 單場達到 2048 分以上。",
            "achievements.item.dailyHero.title": "今日挑戰者",
            "achievements.item.dailyHero.desc": "完成至少 1 次每日挑戰。",
            "achievements.item.streak3.title": "三日連勝",
            "achievements.item.streak3.desc": "連續 3 天完成每日挑戰。"
        },
        en: {
            "brand.tagline": "Simple games. Offline fun.",
            "header.stats": "Statistics",
            "header.settings": "Settings",
            "header.muteOn": "Mute sound",
            "header.muteOff": "Unmute sound",
            "header.theme": "Switch theme",
            "header.themeToLight": "Switch to light mode",
            "header.themeToDark": "Switch to dark mode",
            "header.fullscreen": "Fullscreen",

            "hero.eyebrow": "OFFLINE GAME COLLECTION",
            "hero.subtitle": "A personal collection of browser mini-games built to run completely offline.",
            "hero.continue": "Continue Playing",
            "hero.continueGame": "Continue: {name}",
            "hero.random": "Play Random",

            "library.label": "GAME LIBRARY",
            "library.title": "All Games",
            "library.count": "{count} games",
            "library.countFiltered": "Showing {shown} of {total} games",
            "library.sort": "Sort",
            "library.sort.recent": "Recently Played",
            "library.sort.name": "Name",
            "library.sort.category": "Category",
            "library.sortDirectionAria": "Toggle sort direction",
            "library.sortDir.recent.desc": "↓ Newest first",
            "library.sortDir.recent.asc": "↑ Oldest first",
            "library.sortDir.name.asc": "↑ A → Z",
            "library.sortDir.name.desc": "↓ Z → A",
            "library.sortDir.category.asc": "↑ A → Z",
            "library.sortDir.category.desc": "↓ Z → A",
            "library.searchAria": "Search games",
            "library.searchPlaceholder": "Search by title, description, or category…",
            "library.clearSearch": "Clear search",
            "library.filterGroupAria": "Filter games by category",
            "library.filter.all": "All",
            "library.filter.favorites": "Favorites",
            "library.emptyTitle": "No matching games found",
            "library.emptyMessage": "Try another keyword or switch back to All games.",
            "library.emptyFavoritesTitle": "No favorite games yet",
            "library.emptyFavoritesMessage": "Click the star on any game card to pin your favorites to the top.",
            "library.resetFilters": "Reset Filters",
            "library.card.best": "Best",
            "library.card.plays": "Plays",
            "library.card.playsUnit": "{count}",
            "library.card.lastPlayed": "Last Played",
            "library.card.neverPlayed": "Not played yet",
            "library.card.play": "Play",
            "library.favoriteAdd": "Favorite {name}",
            "library.favoriteRemove": "Remove {name} from favorites",
            "library.relative.justNow": "Just now",
            "library.relative.minutesAgo": "{count}m ago",
            "library.relative.hoursAgo": "{count}h ago",
            "library.relative.daysAgo": "{count}d ago",

            "category.Arcade": "Arcade",
            "category.Puzzle": "Puzzle",
            "category.Action": "Action",
            "category.Sports": "Sports",

            "game.backToLibrary": "← Library",
            "game.score": "Score: {score}",
            "game.newBest": "New Best!",
            "game.copyLink": "Copy link",
            "game.pause": "Pause",
            "game.fullscreen": "Fullscreen",
            "game.dismissStatusAria": "Dismiss status message",
            "game.dismissStatusTitle": "Dismiss",
            "game.instructions": "📖 Instructions",
            "game.restart": "↻ Restart",
            "game.status.autoPaused": "Auto-paused. Resume whenever you're ready.",
            "game.status.copySuccess": "Game link copied",
            "game.status.copyFailed": "Copy failed. Please copy the URL from the address bar.",
            "game.status.invalidAction": "Need help with controls? Click Instructions to check how to play.",
            "game.loading": "Loading \"{name}\"…",
            "game.loadErrorTitle": "Failed to load game",
            "game.loadErrorDesc": "Something went wrong while loading \"{name}\". Please check your connection and try again.",
            "game.retryLoad": "Retry",

            "instructions.title": "Instructions",
            "instructions.close": "Close instructions",

            "stats.title": "Statistics",
            "stats.close": "Close statistics",
            "stats.selectGameAria": "Select game",
            "stats.metric.best": "Best Score",
            "stats.metric.average": "Average",
            "stats.metric.plays": "Plays",
            "stats.metric.lastPlayed": "Last Played",
            "stats.neverPlayed": "Not played yet",
            "stats.chart.title": "Score Trend",
            "stats.chart.subtitle": "Last 20 runs (oldest to newest)",
            "stats.chart.empty": "No score history for \"{name}\" yet. Complete a run to view the trend chart.",
            "stats.chart.aria": "{name} score trend for last {count} runs, best score {max}",
            "stats.chart.pointTitle": "Run #{index}: {score} pts ({date})",
            "stats.chart.singleHint": "Play a few more rounds to build a trend line",
            "stats.history.title": "Recent History",
            "stats.history.subtitle": "Up to last 20 runs",
            "stats.history.empty": "No history recorded yet.",
            "stats.history.bestBadge": "Personal Best",
            "stats.history.scoreUnit": "{score} pts",
            "stats.danger.title": "Data Management",
            "stats.danger.description": "Cleared scores, statistics, or platform preferences cannot be undone.",
            "stats.danger.resetSingle": "Reset This Game",
            "stats.danger.resetAll": "Reset All Data",
            "stats.danger.confirm": "Confirm Reset",
            "stats.danger.cancel": "Cancel",
            "stats.danger.confirmSingle": "Clear best score, play count, and history for \"{name}\"? This cannot be undone.",
            "stats.danger.confirmAll": "Clear all game records, favorites, and platform settings? This cannot be undone.",
            "stats.danger.feedbackSingle": "Cleared records for \"{name}\".",
            "stats.danger.feedbackAll": "Cleared all game records, favorites, and settings.",

            "settings.title": "Settings",
            "settings.close": "Close settings",
            "settings.section.appearance": "Appearance & Motion",
            "settings.theme.label": "Theme Mode",
            "settings.theme.desc": "Follow your system appearance or lock light/dark mode.",
            "settings.theme.system": "System",
            "settings.theme.light": "Light",
            "settings.theme.dark": "Dark",
            "settings.motion.label": "Reduce Motion",
            "settings.motion.desc": "Disable celebration particles and non-essential animations.",
            "settings.section.audio": "Audio",
            "settings.audio.muteLabel": "Sound Effects",
            "settings.audio.muteDesc": "Toggle synthesized UI clicks, high-score, and gameplay sounds.",
            "settings.audio.volumeLabel": "Volume",
            "settings.audio.unsupported": "Web Audio is not supported in this browser.",
            "settings.section.language": "Language",
            "settings.language.label": "Display Language",
            "settings.language.desc": "Switch platform copy and date formatting immediately.",
            "settings.language.zhHant": "繁體中文",
            "settings.language.en": "English",
            "settings.section.data": "Backup & Data",
            "settings.backup.label": "JSON Save Backup",
            "settings.backup.desc": "Export all scores, history, favorites, and preferences as JSON, or restore from a backup file.",
            "settings.backup.export": "Export JSON",
            "settings.backup.import": "Import JSON",
            "settings.backup.exportSuccess": "Exported backup ({count} items).",
            "settings.backup.importSuccess": "Restored backup ({count} items).",
            "settings.backup.importError": "Import failed: {reason}",
            "settings.backup.readError": "Could not read the selected file.",
            "settings.data.manageLabel": "Statistics & Data Reset",
            "settings.data.manageDesc": "Inspect per-game trends or reset individual / all records.",
            "settings.data.openStats": "Open Statistics",

            "backup.error.INVALID_JSON": "The file is not valid JSON.",
            "backup.error.INVALID_FORMAT": "Invalid backup structure.",
            "backup.error.UNSUPPORTED_SCHEMA": "Not a compatible Honeycat Arcade backup file.",
            "backup.error.INVALID_DATA": "Backup is missing a valid data object.",
            "backup.error.TOO_MANY_KEYS": "Backup contains too many entries.",
            "backup.error.INVALID_KEY": "Backup contains an unsupported storage key.",
            "backup.error.INVALID_VALUE": "Backup contains an invalid value.",
            "backup.error.INVALID_STATS_DATA": "Backup contains corrupted game stats.",
            "backup.error.INVALID_TIMESTAMP": "Backup contains an invalid timestamp.",
            "backup.error.INVALID_FAVORITES": "Backup contains an invalid favorites list.",
            "backup.error.INVALID_BEST_SCORE": "Backup contains an invalid best score.",
            "backup.error.INVALID_HISTORY": "Backup contains invalid history data.",

            "footer.aria": "Footer",
            "footer.navAria": "Footer navigation",
            "footer.visit": "Visit",
            "footer.personalSite": "Personal Site",
            "footer.suggestion": "Feedback & Issues",
            "footer.about": "About",
            "footer.projectIntro": "About Project",
            "footer.github": "Project GitHub",

            "header.achievements": "Achievements",
            "daily.eyebrow": "DAILY CHALLENGE",
            "daily.title": "Daily Challenge",
            "daily.heading": "Daily Challenge: {name}",
            "daily.target": "Target Score: {score} pts",
            "daily.status.pending": "Active",
            "daily.status.completed": "Completed",
            "daily.streak": "{count}-day streak",
            "daily.bestStreak": "Best streak: {count}d",
            "daily.cta.play": "Play Daily Challenge",
            "daily.cta.replay": "Play Again",

            "achievements.title": "Achievements",
            "achievements.close": "Close achievements",
            "achievements.summary": "Unlocked {unlocked} of {total} ({percent}%)",
            "achievements.status.unlocked": "Unlocked",
            "achievements.status.locked": "Progress {current} / {target}",
            "achievements.unlockedAt": "Unlocked {date}",
            "achievements.toast.unlocked": "Achievement Unlocked",
            "achievements.item.firstGame.title": "First Steps",
            "achievements.item.firstGame.desc": "Play your first mini-game.",
            "achievements.item.explorer3.title": "Arcade Explorer",
            "achievements.item.explorer3.desc": "Try at least 3 different games.",
            "achievements.item.allRounder.title": "All-Rounder",
            "achievements.item.allRounder.desc": "Play all 7 games in the arcade.",
            "achievements.item.dedicated10.title": "Regular Player",
            "achievements.item.dedicated10.desc": "Complete 10 total play sessions.",
            "achievements.item.curator.title": "Curator",
            "achievements.item.curator.desc": "Favorite at least 3 games.",
            "achievements.item.scoreHunter.title": "Century Club",
            "achievements.item.scoreHunter.desc": "Score 100 or more in any game.",
            "achievements.item.snakeMaster.title": "Snake Charmer",
            "achievements.item.snakeMaster.desc": "Reach a score of 150+ in Snake.",
            "achievements.item.puzzle2048.title": "2048 Alchemist",
            "achievements.item.puzzle2048.desc": "Reach a score of 2048+ in 2048.",
            "achievements.item.dailyHero.title": "Daily Victor",
            "achievements.item.dailyHero.desc": "Complete at least 1 Daily Challenge.",
            "achievements.item.streak3.title": "Hat Trick Streak",
            "achievements.item.streak3.desc": "Complete Daily Challenges 3 days in a row."
        }
    };

    const listeners = new Set();

    function normalizeLanguage(lang) {
        if (typeof lang !== "string") {
            return DEFAULT_LANGUAGE;
        }

        const trimmed = lang.trim();

        if (SUPPORTED_LANGUAGES.includes(trimmed)) {
            return trimmed;
        }

        if (trimmed.toLowerCase().startsWith("en")) {
            return "en";
        }

        if (trimmed.toLowerCase().startsWith("zh")) {
            return "zh-Hant";
        }

        return DEFAULT_LANGUAGE;
    }

    function readSavedLanguage() {
        const storage = window.MiniArcadeStorage;

        if (!storage || typeof storage.getSetting !== "function") {
            return DEFAULT_LANGUAGE;
        }

        const saved = storage.getSetting(LANGUAGE_SETTING);

        if (!saved) {
            return DEFAULT_LANGUAGE;
        }

        return normalizeLanguage(saved);
    }

    let currentLanguage = readSavedLanguage();

    function syncHtmlLang() {
        if (document.documentElement) {
            document.documentElement.lang = currentLanguage;
        }
    }

    function interpolate(template, params) {
        if (!params || typeof params !== "object") {
            return template;
        }

        return template.replace(/\{(\w+)\}/g, (match, key) =>
            Object.prototype.hasOwnProperty.call(params, key)
                ? String(params[key])
                : match
        );
    }

    function t(key, params) {
        const table = MESSAGES[currentLanguage] || MESSAGES[DEFAULT_LANGUAGE];
        const fallbackTable = MESSAGES[DEFAULT_LANGUAGE];
        const raw = Object.prototype.hasOwnProperty.call(table, key)
            ? table[key]
            : Object.prototype.hasOwnProperty.call(fallbackTable, key)
                ? fallbackTable[key]
                : key;

        return interpolate(raw, params);
    }

    function translateElement(element) {
        if (!(element instanceof Element)) {
            return;
        }

        const textKey = element.getAttribute("data-i18n");
        if (textKey) {
            element.textContent = t(textKey);
        }

        const placeholderKey = element.getAttribute("data-i18n-placeholder");
        if (placeholderKey) {
            element.setAttribute("placeholder", t(placeholderKey));
        }

        const titleKey = element.getAttribute("data-i18n-title");
        if (titleKey) {
            element.setAttribute("title", t(titleKey));
        }

        const ariaLabelKey = element.getAttribute("data-i18n-aria-label");
        if (ariaLabelKey) {
            element.setAttribute("aria-label", t(ariaLabelKey));
        }
    }

    function applyTranslations(root) {
        const scope = root && typeof root.querySelectorAll === "function"
            ? root
            : document;

        if (!scope || typeof scope.querySelectorAll !== "function") {
            return;
        }

        if (scope instanceof Element) {
            translateElement(scope);
        }

        scope
            .querySelectorAll(
                "[data-i18n], [data-i18n-placeholder], [data-i18n-title], [data-i18n-aria-label]"
            )
            .forEach(translateElement);
    }

    function notifyListeners() {
        listeners.forEach(listener => {
            try {
                listener(currentLanguage);
            } catch (error) {
                console.warn("Honeycat Arcade：語言切換監聽器執行失敗。", error);
            }
        });
    }

    function setLanguage(lang, options = {}) {
        const nextLang = normalizeLanguage(lang);
        const shouldPersist = options.persist !== false;

        currentLanguage = nextLang;
        syncHtmlLang();

        if (
            shouldPersist &&
            window.MiniArcadeStorage &&
            typeof window.MiniArcadeStorage.setSetting === "function"
        ) {
            window.MiniArcadeStorage.setSetting(LANGUAGE_SETTING, nextLang);
        }

        applyTranslations(document);
        notifyListeners();
        return currentLanguage;
    }

    function reloadFromStorage() {
        const nextLang = readSavedLanguage();
        currentLanguage = nextLang;
        syncHtmlLang();
        applyTranslations(document);
        notifyListeners();
        return currentLanguage;
    }

    function getLanguage() {
        return currentLanguage;
    }

    function getSupportedLanguages() {
        return SUPPORTED_LANGUAGES.slice();
    }

    function onChange(listener) {
        if (typeof listener !== "function") {
            return () => {};
        }

        listeners.add(listener);

        return () => {
            listeners.delete(listener);
        };
    }

    function formatDateTime(input) {
        const date = input instanceof Date ? input : new Date(input);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        const locale = currentLanguage === "en" ? "en-US" : "zh-TW";

        try {
            return new Intl.DateTimeFormat(locale, {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false
            }).format(date);
        } catch {
            return date.toISOString().slice(0, 16).replace("T", " ");
        }
    }

    syncHtmlLang();

    return {
        getLanguage,
        setLanguage,
        reloadFromStorage,
        getSupportedLanguages,
        t,
        applyTranslations,
        onChange,
        formatDateTime
    };
})();

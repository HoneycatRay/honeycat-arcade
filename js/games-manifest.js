/**
 * Honeycat Arcade
 * Games Manifest
 *
 * 集中宣告 7 款遊戲的詮釋資料與靜態資源路徑，
 * 供首頁遊戲庫渲染、每日挑戰、成就統計與按需懶載入（Lazy Loading）共用。
 */

window.MiniArcadeManifest = (() => {
    const MANIFEST_ENTRIES = [
        {
            id: "snake",
            registryKey: "snake",
            name: "貪吃蛇",
            icon: "🐍",
            description: "吃掉食物、變得更長，並避免撞到自己。",
            category: "Arcade",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/snake.css"],
            scripts: ["js/games/snake.js"]
        },
        {
            id: "2048",
            registryKey: "game2048",
            name: "2048",
            icon: "🔢",
            description: "滑動方塊，合併相同數字並挑戰 2048。",
            category: "Puzzle",
            tags: ["單人", "滑動操作"],
            styles: ["css/games/2048.css"],
            scripts: ["js/games/2048.js"]
        },
        {
            id: "minesweeper",
            registryKey: "minesweeper",
            name: "踩地雷",
            icon: "💣",
            description: "找出安全格、標記地雷，避免踩中地雷。",
            category: "Puzzle",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/minesweeper.css"],
            scripts: ["js/games/minesweeper.js"]
        },
        {
            id: "tetris",
            registryKey: "tetris",
            name: "俄羅斯方塊",
            icon: "🧩",
            description: "旋轉並排列方塊，消除完整橫列取得高分。",
            category: "Puzzle",
            tags: ["單人", "觸控友善"],
            styles: ["css/games/tetris.css"],
            scripts: ["js/games/tetris.js"]
        },
        {
            id: "flappy-sky",
            registryKey: "flappySky",
            name: "Flappy Sky",
            icon: "🐦",
            description: "拍動翅膀穿越水管，在天空中飛得更遠。",
            category: "Arcade",
            tags: ["單人", "單鍵操作"],
            styles: ["css/games/flappy-sky.css"],
            scripts: ["js/games/flappy-sky.js"]
        },
        {
            id: "drive-ahead",
            registryKey: "driveAhead",
            name: "Drive Ahead!",
            icon: "🏎️",
            description: "駕駛特技車跳躍衝撞，撞中對手駕駛頭部得分，先拿 3 分獲勝。",
            category: "Racing",
            tags: ["單人對戰", "虛擬搖桿"],
            styles: ["css/games/drive-ahead.css"],
            scripts: ["js/games/drive-ahead.js"]
        },
        {
            id: "honey-cat-volleyball",
            registryKey: "honeyCatVolleyball",
            name: "蜂蜜貓打排球",
            icon: "🐱",
            description: "操控三花貓跳躍、撲球與殺球，來一場經典沙灘排球對決。",
            category: "Sports",
            tags: ["單人 / 雙人", "觸控友善"],
            styles: ["css/games/honey-cat-volleyball.css"],
            scripts: ["js/games/honey-cat-volleyball.js"]
        }
    ];

    function cloneEntry(entry) {
        return {
            id: entry.id,
            registryKey: entry.registryKey,
            name: entry.name,
            icon: entry.icon,
            description: entry.description,
            category: entry.category,
            tags: entry.tags.slice(),
            styles: entry.styles.slice(),
            scripts: entry.scripts.slice()
        };
    }

    function getAll() {
        return MANIFEST_ENTRIES.map(cloneEntry);
    }

    function getById(gameId) {
        if (typeof gameId !== "string") {
            return null;
        }

        const found = MANIFEST_ENTRIES.find(entry => entry.id === gameId);
        return found ? cloneEntry(found) : null;
    }

    function getAssetPaths() {
        const styles = [];
        const scripts = [];

        MANIFEST_ENTRIES.forEach(entry => {
            entry.styles.forEach(path => {
                if (!styles.includes(path)) {
                    styles.push(path);
                }
            });
            entry.scripts.forEach(path => {
                if (!scripts.includes(path)) {
                    scripts.push(path);
                }
            });
        });

        return { styles, scripts };
    }

    return {
        games: getAll(),
        getAll,
        getById,
        getAssetPaths
    };
})();

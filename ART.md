# 山河之旅 Plus 美术素材

以下原创素材使用内置 ImageGen 生成，再编码为 WebP。旅行棋子使用带透明通道的图集，按上排兵马俑、熊猫、青铜大立人，下排锦鲤、仙鹤、醒狮排列。

## 生成提示词

### `public/art/journey.webp`

A breathtaking full bleed, landscape 16:9 main menu background painting for an original premium Chinese family board game. Art only. Exquisitely detailed Chinese Song dynasty blue-green shanshui handscroll illustration meets beautiful stylized game key art. Dramatic near cliffs and sculpted pines framing both sides, a scenic vermilion-roof pagoda above an ancient Chinese village on the tall right cliff, distant turquoise and malachite mountain peaks receding in layers of warm ivory mist, a few rust orange maple trees, delicate glints of metallic gold, glowing early morning sunlight. Pale warm ivory open sky at upper middle, a small glowing vermilion orange sun at 70 percent across, a few distant black birds at upper left, masses arranged toward the sides. A winding luminous jade river in the valley center with tiny wooden junk boats with ochre sails. Front foreground bottom 33% is a completely empty flat wide horizontal warm honey-walnut wooden board game tabletop extending to both sides, visible natural wood grain, in soft warm light, vista beyond its straight back edge. Upper central 45 percent of image must be very light uncluttered luminous ivory haze for an upcoming title, keep peaks low in the middle. Sophisticated elegant confident ink brushwork with gouache painted highlights, subtle paper texture, depth and atmosphere, colorful mineral pigments, dreamlike, NOT a photo. Only the landscape and empty table. No pawns or game components. NO text, NO letters or seals, NO watermark, NO borders, NO UI.

### `public/art/travelers.webp`

Landscape 3:2 transparent PNG sprite sheet of exactly SIX separate stunningly detailed high-end collectible miniature Chinese tabletop board-game pieces. Layout is a precise uniform grid THREE columns and TWO rows, one centered miniature per square cell, evenly spaced and same apparent size, sufficient padding around EACH miniature in its own cell, completely isolated with space between, no overlap. Each character sculpted and hand painted glossy ceramic resin mounted on the SAME STYLE short circular jade-green pedestal with metallic gold double rim and cloud motif accents. Realistic polished 3D game asset render. Slight front three quarter 15 degree view, see the top of their bases. Adorable but sophisticated heroic, bold and instantly recognizable silhouettes, chibi with large expressive heads, fine embossed brocade details and gold ornament, warm upper-left sunlight, cool shadow side, soft studio lighting. Top row left: a warm burnished terracotta armored ancient Chinese Qin warrior figurine with mustache and tidy topknot bun in sculpted brown clay lamellar armor. Top row middle: an adorable fat sitting giant black and white panda holding a bamboo sprig with bright green leaves. Top row right: a beautiful ancient Chinese Sanxingdui bronze standing human statue in oxidized turquoise green with huge ears, large square ceremonial crown, embossed golden mask and robes, outstretched ring-shaped hands. Bottom row left: a dynamic orange red and white koi fish leaping upward in midair from a tiny curling blue splash of water. Bottom middle: an elegant white Chinese red-crowned crane bird with long curved neck, long black beak, black wing tips, graceful white feathers. Bottom right: adorable rich vermilion Chinese New Year lion dance figurine with two huge round eyes, fluffy white eyebrows and gold scrollwork. Exactly 6 figurines. No lettering, no watermark, no frames, no background or floor. True transparency around each whole individual item.

### `public/art/atlas.webp`

Create a luxurious full-bleed illustrated landscape texture in 3:2 horizontal wide format, an ancient Chinese travel game board's hand painted ground, a high bird's eye view almost top-down of continuous terrain. Extremely beautiful meticulous Song dynasty traditional Chinese blue-green shanshui painting in pale mineral pigment on warm light ivory xuan paper. No writing whatsoever, no game pieces. Composition: elaborate, tall jagged blue-green and snowy Himalayan mountain ranges and swirling ivory auspicious wisps of cloud ONLY on the far left edge stretching along top left, golden desert dunes in northwest. A delicate ancient stone wall snaking along distant forested mountain ridges at the top center. MISTY LOW CONTRAST open pale jade grass meadows and cream paper with sparse tiny scenic details covering much of the center and right. A winding, thin muted turquoise blue river across the broad lower middle from west to east. Darker malachite and turquoise karst foothills and little pines just in the lower left corner. The far right edge and bottom right corner have a pale turquoise sea with delicate white traditional Chinese wave lines, some tiny islands, one tiny red-sail junk boat. Wispy gold lines, subtle hand painted engraved details and a few small red maple trees. Strong sense of height dropping from highest in west to lowland plains in east. Scenic edges, bright quiet pale cream color across the central 75% for future game elements. No dominant individual subject, no giant features. No sky, no horizon, no frame or border. No towns, no labels, no map icons, no roads, no text, no lettering or seals, no watermarks, no UI.

### `public/art/land.webp`

Create a single high-quality, edge to edge rectangular TERRAIN ALBEDO TEXTURE asset for an original 3D miniature China adventure board game. Landscape format 3:2. Very high bird's eye straight down across a solid continent, absolutely NO coastline, NO ocean, no visible edges; will be UV mapped onto a custom 3D mesh. Beautiful lush, painterly stylized strategy game world terrain in the style of a handcrafted fantasy diorama, delicate Chinese mineral blue-green gouache. A harmonious colorful world. Left third is majestic snow-capped craggy teal Himalayan mountain ranges with soft white snow and rocky cliffs and a sunlit golden sand desert basin at upper left. In the upper middle sandy ochre grasslands transition to light spring green rolling hills. Entire right 60% is luminous lime and jade green grassy meadows with tiny irregular clumps of forest, terraced rice paddies in the southeast, vivid cyan blue winding thin rivers flowing east to right edge and tiny turquoise lakes, misty dark jade karst ridges through the lower middle. Deep pine forests and a little white snow in the far right upper corner. Warm sunlight from upper left, beautiful soft shadows, handmade tactile textures, appealing welcoming saturated colors. A sense of vast scale as if looking down over thousands of kilometers. Keep the visual density moderate to allow gameplay on top; individual trees and details are tiny. Full bleed rectangular top down view, no sky, no horizon, no borders, no roads, no UI, no characters, no buildings, not a political map, no game components, absolutely NO text or symbols.

## 微缩棋盘

地表轮廓依据 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域数据，经 [world-atlas](https://github.com/topojson/world-atlas) 简化到游戏坐标。城市位置为棋盘可读性作了调整。棋盘只沿海岸落到水面，北部、西部和西南部的陆地延伸至视野外。周边地形是装饰性山水，不表示行政边界。地表叠加 `atlas.webp` 和 `land.webp`，以青绿山水为主，河流、山峰、松树、城镇和地标分层绘制。

## 回合镜头和掷骰

三维镜头按棋子、所选路线和屏幕比例取景。大屏直接使用棋盘视角，牌面和车票单独覆盖在画面上。骰子投掷音效 `public/dice.wav` 使用 Sound 原创生成，录音长度 1.5 秒。

## 棋子

棋盘和选角共用 `travelers.webp`。Three.js 按每个角色的外轮廓、面部和躯干体积建立双面浮雕网格，配独立的玉色鎏金底座。原画的彩绘细节用于正面贴图，镜头保持在正面一侧，走动时棋子沿路线跳跃、转身。

## 公开城市卡

`public/art/postcards-0.webp` 至 `postcards-4.webp` 为 ImageGen 制作的原创城市插画。前两张图集按 3 × 3 排列，后三张按 2 × 2 排列，第三、四张各取前三格，第五张使用全部四格。按行读取，与 `src/data/scoringCards.ts` 中的 28 张城市卡依次对应。第四张图集绘有台北一〇一、维港红帆和大三巴牌坊。第五张图集依次绘有喀什古城、伊宁花田、和田白玉河和日喀则的金顶。桌面缩略图、开场示范和收卡特写共用这些插画。翻牌声 `public/collect.wav` 由 Sound 制作，时长 1.1 秒。

## 备用棋盘

`public/art/board.webp` 是用游戏自己的 Three.js 场景离线渲染的无字底图。复用大陆、山脊、地标、轨道、海面和主光源，省略棋子与城市名。正交相机朝向原点，位置为 `(0, 2000 * pitch, 2000 * tilt)`，显示范围左右各 700、上下各 480，输出 2800 × 1920 WebP。这样中央 1000 × 660 个地图单位与城市按钮坐标一致。修改地标或线路后应重新渲染。仅在实时 3D 不可用时按需载入。

## 驿站和声音

驿站使用青绿色小底座，每个站点都有独立地标。石家庄、太原、济南、合肥和西宁分别采用赵州桥、双塔、趵突泉、科学岛的原子模型和白塔。位置和路线为 Plus 版自行设计。手机上可放大查看站名。

`public/mountains.mp3` 为 Sound 原创的拨弦与笛声配乐，从生成的录音中按乐句交叉淡化成 40 秒循环。`public/spark.mp3` 和 `public/tumble.mp3` 为 Sound 制作的闪光与滚落音效。粒子用 CSS 绘制，随城市卡、好事或波折分别播放，系统开启减少动态效果时隐藏。

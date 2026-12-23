# arknights-ios-bilibili

> [!WARNING]
> **本项目完全免费，禁止用于任何商业用途。**<br>
> **本项目为个人独立开源项目，与《明日方舟》、鹰角网络（Hypergryph）以及哔哩哔哩（Bilibili）官方均无任何关联。**<br>
> **安全提示：请务必仅从本仓库或下方列出的官方镜像获取配置与脚本，切勿使用他人转发、网盘/群文件或付费购买的魔改脚本，详见 [账号安全与防盗号建议](#账号安全与防盗号建议)。**

在不越狱、不修改 IPA、不重签名客户端的前提下，通过 **Quantumult X**、**Shadowrocket**、**Loon** 或 **ProxyPin**（免费）规则，使 iOS 原版客户端登录《明日方舟》B 服账号（无需登录官服账号）。

## Quantumult X 配置

1. 在 **设置 -> MitM** 中生成、安装并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 信任根证书。
2. 在 **设置 -> 重写 -> 引用 -> `+`** 中添加以下任一订阅链接：
   - **GitHub**：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/quantumultx/arknights-ios-bilibili.conf
     ```
   - **国内镜像**：
     ```text
     https://dl.naptila.cc/arknights/quantumultx/arknights-ios-bilibili.conf
     ```
3. 开启 **MitM** 与 **重写** 总开关。

## Shadowrocket 配置

1. 在 **配置 -> 当前配置 `(i)` -> HTTPS 解密** 中开启开关，生成、安装并在 iOS 证书信任设置中信任 CA 证书。
2. 在 **配置 -> 模块 -> `+`** 中添加并启用以下任一模块链接：
   - **GitHub**：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/shadowrocket/arknights-ios-bilibili.sgmodule
     ```
   - **国内镜像**：
     ```text
     https://dl.naptila.cc/arknights/shadowrocket/arknights-ios-bilibili.sgmodule
     ```
3. 首页 **「全局路由」** 建议设为 **直连**（首次拉取远程模块与脚本缓存后即可全程直连）。

## Loon 配置

1. 在 **配置 -> 证书管理** 中生成、安装并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 信任 CA 证书，并开启 **MITM** 与 **脚本** 开关。
2. 在 **配置 -> 插件 -> `+`** 中添加并启用以下任一插件链接：
   - **GitHub**：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/loon/arknights-ios-bilibili.plugin
     ```
   - **国内镜像**：
     ```text
     https://dl.naptila.cc/arknights/loon/arknights-ios-bilibili.plugin
     ```

## ProxyPin 配置（免费）

> [!CAUTION]
> **必看安全提示**：ProxyPin 默认内置的根证书与私钥对**所有用户完全相同且已在开源仓库公开**。直接安装并信任默认证书会导致严重中间人劫持风险（即使关闭 ProxyPin 也会长期存在）。**安装前务必先点「重新生成根证书」**，切勿直接安装默认证书！<br>
> 若此前已安装过默认根证书（名称仅显示为 `ProxyPin CA` 且不带日期与随机后缀），请先前往 iOS `设置 -> 通用 -> VPN 与设备管理` **删除旧描述文件**，再按下方步骤重新生成并安装。

1. 在 App Store 下载安装 **ProxyPin**（国区可免费下载）。
2. 打开 ProxyPin，进入底部 **设置 -> HTTPS 代理**：
   1. **先点击「重新生成根证书」并确认**（在本机生成专属的独立根证书与私钥，名称会带有日期与随机码，如 `ProxyPin CA (YYYY-MM-DD,XXXXXX)`）；
   2. 开启 **启用 HTTPS 代理** 开关；
   3. 点击 **安装根证书** 安装刚生成的新描述文件，并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 开启完全信任。
3. 使用 Safari 下载以下任一脚本配置文件（保存到「文件」）：
   - **GitHub**：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/proxypin/arknights-ios-bilibili.json
     ```
   - **国内镜像**：
     ```text
     https://dl.naptila.cc/arknights/proxypin/arknights-ios-bilibili.json
     ```
4. 在底部 **配置 -> 脚本**（或左上角抽屉菜单 -> **脚本**）中开启 **启用脚本工具**，点击 **导入** 选择刚下载的 `arknights-ios-bilibili.json` 并确认该脚本已开启。

## 使用方法

1. 开启（或重连）Quantumult X / Shadowrocket / Loon / ProxyPin。
2. 用 **Safari** 打开控制面板并点击 **「B站 App 扫码登录」**：
   ```text
   https://ak-conf.hypergryph.com/ak-bili-panel
   ```
3. 彻底划掉《明日方舟》后台并重新打开；若界面已有记住的官服账号请先点**切换账号**，在**账号登录弹窗**中点击**二维码图标**（非打开摄像头的「扫一扫」）即可进入 B 服。
4. 进入游戏大厅后可**直接关闭 VPN** 正常游玩，不会掉线。
5. **切回官服**：关闭 VPN（或关闭订阅规则/模块）后重启游戏即可。

> [!IMPORTANT]
> B 服模式下**无法在 iOS 端进行游戏内充值**，如需充值请使用 B 站官方渠道。

## 账号安全与防盗号建议

> [!CAUTION]
> 代理脚本在开启 HTTPS 解密（MitM）后可以读取并改写命中域名的登录请求。一旦导入被他人篡改、植入窃密代码的恶意脚本，你的 B 站游戏登录态（`access_key` / Token / 会话凭据）可能会被静默外发，从而导致**账号被盗**。使用前请务必注意以下事项：

1. **只从官方唯一可信来源获取规则与脚本**
   - 本项目仅通过 GitHub 仓库（`https://github.com/Naptila/arknights-ios-bilibili` / `https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/...`）与唯一国内镜像（`https://dl.naptila.cc/arknights/...`）发布。
   - **切勿**导入或购买来自闲鱼、贴吧、小红书、B 站私信、QQ/微信群、网盘或第三方搬运站的「打包版 / 整合版 / 懒人版 / 付费版」配置文件或 `.js` 脚本。
2. **有条件推荐自行 Fork 托管**
   - 如果有 GitHub 账号且具备一定动手能力，**推荐先 Fork 本项目到自己的仓库**，核对代码无误后将订阅/配置中的 `raw.githubusercontent.com` 链接替换为自己仓库的地址（或托管到自己可控的存储/镜像），后续拉取上游更新前先对比 Diff 再同步，从源头杜绝脚本被他人篡改的风险。
3. **务必使用本机独立生成的 CA 根证书**
   - **ProxyPin 用户**：ProxyPin 默认根证书与私钥全网共享且已公开，**严禁直接信任默认证书**；务必先在 `设置 -> HTTPS 代理` 中点击 **「重新生成根证书」** 再安装信任（若已安装默认证书，请先在 iOS `VPN 与设备管理` 中删除旧描述文件）。
   - **Quantumult X / Shadowrocket / Loon 用户**：三者在客户端内点击「生成证书」时均会本机随机生成独立私钥，但**切勿**直接信任他人分享的「懒人整套配置」里自带的 `ca-p12` 证书，请始终使用自己设备本地生成的根证书。
4. **导入前核对脚本地址与内容**
   - **Quantumult X / Shadowrocket / Loon**：添加远程订阅后，查看配置中的 `script-path` 或重写脚本链接，确认域名严格为 `raw.githubusercontent.com/Naptila/arknights-ios-bilibili/`、`dl.naptila.cc/arknights/` 或你自己 Fork 的仓库地址，谨防拼写相似的仿冒域名。
   - **ProxyPin（重点警惕）**：ProxyPin 的 `.json` 文件支持**直接内联完整的 `script` 代码**，即使文件名相同，他人发来的文件也可能已被暗中注入盗号逻辑或删除 `remoteUrl`。请务必亲自从上方官方链接或自己 Fork 的仓库下载，不要直接导入别人转发的 `.json` 文件。
   - **核对 MitM 域名**：不要使用附带来源不明脚本、或无故要求开启全局 `*` HTTPS 解密的配置。
5. **保护敏感凭据，不要外发抓包或配置**
   - **切勿**向陌生人发送抓包记录（`.har`、代理请求日志）、本地存储备份或导出后的个人配置，这些内容往往包含有效的 `access_key`、`channelToken` 等登录凭据。
   - 不要轻信「远程帮你配置」「代登」「扫码代上号」等操作。
6. **日常自查与疑似中招后的应急处理**
   - 本项目所有登录请求均**直连**鹰角官方与哔哩哔哩官方接口，不会向任何第三方服务器上传账号凭据；进入游戏大厅后也可直接关闭代理。若在代理工具的请求记录中发现脚本向陌生域名外发数据，请立即停用并删除。
   - 如曾使用过来路不明的脚本或怀疑凭据泄露：
     1. 立即删除不明模块/规则/脚本，并在控制面板 `https://ak-conf.hypergryph.com/ak-bili-panel` 中点击 **「清除凭据」** 清除本地保存的登录态；
     2. 立即前往哔哩哔哩官方 App / 官网**修改密码**、**踢出异常登录设备**，并开启登录保护或二次验证；
     3. 确认已切换回本仓库官方源后再重新登录。

---

## 免责声明

一旦下载、导入或使用本项目脚本与配置，即视为您已充分阅读并同意以下条款：

- **使用范围**：本项目仅供个人学习交流及跨平台游玩本人合法持有的游戏账号，请遵守对应游戏的用户协议。
- **风险说明**：本项目仅在本地代理层改写登录请求，全程不修改游戏客户端文件，进入游戏大厅后即可关闭代理；但由于属于第三方辅助工具，无法保证完全不受官方后续策略变动影响，**请自行评估并承担使用风险**。
- **隐私与关联声明**：本项目与《明日方舟》、鹰角网络（Hypergryph）及哔哩哔哩（Bilibili）官方均无任何隶属、合作或授权关系；B 站登录凭据仅保存在本地代理工具存储中，可随时在控制面板点击 **「清除凭据」** 移除，所有请求均直连官方接口。
- **获取渠道与反馈**：请仅从本仓库或上方官方镜像获取配置与脚本，切勿使用来源不明的二次修改版本；如本仓库内容涉及版权或合规问题，请通过邮箱联系作者，收到后会第一时间处理。

## 开源协议

本项目基于 [GNU General Public License v3.0 (GPL-3.0)](LICENSE) 协议开源，完全免费，禁止倒卖。

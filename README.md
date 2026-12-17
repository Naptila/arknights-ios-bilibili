# arknights-ios-bilibili

> [!WARNING]
> **本项目完全免费，禁止商用。**
> **本项目为个人独立开源项目，与《明日方舟》、鹰角网络（Hypergryph）以及哔哩哔哩（Bilibili）官方均无任何关联。**

在不越狱、不修改 IPA、不重签名客户端的前提下，通过 **Quantumult X**、**Shadowrocket**、**Loon** 或 **ProxyPin**（免费）规则，使 iOS 原版客户端登录《明日方舟》B 服账号（无需登录官服账号）。

## Quantumult X 配置

1. 在 **设置 -> MitM** 中生成、安装并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 信任根证书。
2. 在 **设置 -> 重写 -> 引用 -> `+`** 中添加以下任一订阅链接：
   - GitHub Raw：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/quantumultx/arknights-ios-bilibili.conf
     ```
   - 国内备用镜像：
     ```text
     https://dl.naptila.cc/arknights/quantumultx/arknights-ios-bilibili.conf
     ```
3. 开启 **MitM** 与 **重写** 总开关。

## Shadowrocket 配置

1. 在 **配置 -> 当前配置 `(i)` -> HTTPS 解密** 中开启开关，生成、安装并在 iOS 证书信任设置中信任 CA 证书。
2. 在 **配置 -> 模块 -> `+`** 中添加并启用以下任一模块链接：
   - GitHub Raw：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/shadowrocket/arknights-ios-bilibili.sgmodule
     ```
   - 国内备用镜像：
     ```text
     https://dl.naptila.cc/arknights/shadowrocket/arknights-ios-bilibili.sgmodule
     ```
3. 首页 **「全局路由」** 建议设为 **直连**（首次拉取远程模块与脚本缓存后即可全程直连）。

## Loon 配置

1. 在 **配置 -> 证书管理** 中生成、安装并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 信任 CA 证书，并开启 **MITM** 与 **脚本** 开关。
2. 在 **配置 -> 插件 -> `+`** 中添加并启用以下任一插件链接：
   - GitHub Raw：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/loon/arknights-ios-bilibili.plugin
     ```
   - 国内备用镜像：
     ```text
     https://dl.naptila.cc/arknights/loon/arknights-ios-bilibili.plugin
     ```

## ProxyPin 配置（免费）

1. 在 App Store 下载安装 **ProxyPin**（国区可免费下载）。
2. 打开 ProxyPin，在底部 **设置 -> HTTPS 代理** 中开启开关，安装根证书并前往 iOS `设置 -> 通用 -> 关于本机 -> 证书信任设置` 信任该证书。
3. 使用 Safari 下载以下任一脚本配置文件（保存到「文件」）：
   - GitHub Raw：
     ```text
     https://raw.githubusercontent.com/Naptila/arknights-ios-bilibili/main/proxypin/arknights-ios-bilibili.json
     ```
   - 国内备用镜像：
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

## 协议与免责声明

- 基于 **GNU GPL v3.0** 协议开源，详见 [LICENSE](LICENSE)。
- 本项目与《明日方舟》、鹰角网络（Hypergryph）及哔哩哔哩（Bilibili）均无任何隶属、合作或授权关系。
- B 站登录凭据仅保存在本地代理工具存储中，可随时在控制面板点击 **「清除凭据」** 删除；使用风险由使用者自行承担。

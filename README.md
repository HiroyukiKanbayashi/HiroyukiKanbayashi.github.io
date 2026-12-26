# Hiroyuki's Apps — 自作アプリポータル

GitHub上の自作フロントエンドアプリをまとめて紹介・公開するためのポータルサイトです。  
**GitHub Pages** 上で完全無料で運用できます。

---

## 公開範囲のコントロール（全アプリが勝手に公開されない仕組み）

このポータルは **オプトイン（許可制）** で動作します。

1. **デフォルト非公開**: GitHubリポジトリに特定の Topic（初期設定: `portal-app`）を付けない限り、ポータルには一切掲載されません。
2. **プライベート / フォーク / アーカイブ済みは自動除外**: 公開リポジトリのみ対象です。
3. **個別の一時非表示**: `data/overrides.json` で `"hidden": true` を指定すると、Topicを外さずにポータルから隠せます。

---

## 初期公開手順（GitHub Pages）

### 1. GitHubにリポジトリを作成
GitHub上で **`HiroyukiKanbayashi.github.io`** という名前の **Public** リポジトリを作成します。

### 2. ローカルのコードをPush
```bash
git init
git add .
git commit -m "Initial commit: app portal"
git branch -M main
git remote add origin https://github.com/HiroyukiKanbayashi/HiroyukiKanbayashi.github.io.git
git push -u origin main
```

### 3. GitHub Pagesを有効化
1. `HiroyukiKanbayashi.github.io` リポジトリの **Settings → Pages** を開く
2. **Build and deployment → Source** を **`GitHub Actions`** に変更
3. **Actions** タブからワークフローが成功すると、`https://hiroyukikanbayashi.github.io/` で公開されます

---

## アプリをポータルに追加・非公開にする方法

### アプリを公開リストに載せる
1. 公開したいアプリのリポジトリを開く（Publicであること）
2. 右上の **About** の歯車アイコン → **Topics** に **`portal-app`** を追加して保存
3. そのアプリ自体をGitHub Pagesで公開していれば（`Settings → Pages`）、自動的に `https://hiroyukikanbayashi.github.io/<リポジトリ名>/` がリンク先になります  
   （※外部URLにホスティングしている場合は、リポジトリの About → **Website** にURLを設定するとそちらが優先されます）
4. ポータル側リポジトリの **Actions → Sync GitHub Repos & Deploy Portal → Run workflow** を押すと即反映されます（押さなくても毎日朝9時に自動同期されます）

### アプリをポータルから外す
- 対象リポジトリの Topics から **`portal-app`** を削除する（一番簡単）
- または `data/overrides.json` に `"hidden": true` を書く

---

## 日本語説明・サムネイル・並び順のカスタマイズ

`data/overrides.json` にリポジトリ名ごとに設定を追加できます。

```json
{
  "repos": {
    "my-awesome-app": {
      "title": "すごいアプリ",
      "description": "ここに日本語での紹介文を書けます。",
      "category": "ツール",
      "tags": ["React", "TypeScript"],
      "thumbnail": "./images/my-awesome-app.png",
      "featured": true,
      "order": 1,
      "hidden": false
    }
  },
  "manualApps": []
}
```

- 画像ファイルは `public/images/` に置くと `./images/ファイル名.png` で参照できます。
- サイトタイトルや対象Topic名を変えたい場合は `portal.config.json` を編集してください。

---

## ローカル開発コマンド

```bash
# 依存パッケージのインストール
npm install

# 開発サーバー起動（プレビュー）
npm run dev

# GitHubから最新データを手動同期
npm run sync

# 本番ビルド確認
npm run build
```

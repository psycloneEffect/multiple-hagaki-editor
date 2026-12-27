# Cloudflare Workers への公開

## 公開前の確認

Node.js 24 と Wrangler 4.177.0 で検証。リポジトリのルートで実行します。

```sh
node build.cjs
npx --yes wrangler@4.177.0 deploy --dry-run
```

ビルドは動作テストを実行し、dist に index.html、app.js、styles.css をコピーします。予定外のファイルが dist にあると停止します。画像や編集データを dist に置かないでください。

## 公開するとき

1. 設定を含むコミットを GitHub の main に反映します。
2. Cloudflare の Workers & Pages で対象アカウントを確認し、GitHub の psycloneEffect/multiple-hagaki-editor を Workers Builds に接続します。既存の同名 Worker がある場合は用途を確認してください。
3. 下表を設定します。デプロイを実行すると公開され、以後 main の更新も自動配信されます。

| 項目 | 設定 |
|---|---|
| Worker 名 | multiple-hagaki-editor |
| 本番ブランチ | main |
| ルート | リポジトリ直下 |
| ビルド | node build.cjs |
| デプロイ | npx --yes wrangler@4.177.0 deploy |

4. Worker の Settings → Domains & Routes → Add → Custom Domain で、利用するゾーンと完全なホスト名を確認して追加します。既存サイトと競合する DNS レコードを上書きしないでください。workers.dev のサブドメインを使う場合は、アカウントの workers.dev 設定と Worker の URL を確認してください。
5. HTTPS で開き、画像選択、文字入力、縦横切替、保存・再読込、PNG 出力を確認します。

[静的ファイルの設定](https://developers.cloudflare.com/workers/static-assets/binding/) · [独自ドメイン](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)

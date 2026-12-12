# 全国農業高校・農業大学校デジタルコンテスト

[公開ページ](https://agri-digital-contest.github.io/contest/) ｜ [配信状況](https://github.com/agri-digital-contest/agri-digital-contest.github.io/actions) ｜ [編集画面](https://agri-contest-editor.onrender.com/)

## 担当者の交代・公開
1. 管理者は Settings → Collaborators and teams から担当者本人を Write で招待。担当者は招待を承認。退任者のアクセスを削除。Write はコードも変更できるため信頼できる担当者に限る。
2. 編集画面から GitHub でログイン。自分で開始した画面のコードを github.com/login/device に入力し Agri Digital Contest CMS を承認する。認証情報やコードを他者に渡さない。
3. 対象年度を選ぶ。現在の受賞校名は2025年度「本審査結果・受賞校」で一度だけ変更。2026年度「トップの3校」は受賞記録を選択し、紹介文・背景・順序を調整。既存の3枠は部門見出しに合わせて選択する。
4. 下書き保存はチームで共有。公開済みと編集中をプレビューで比較。「保存して公開」で全年度の表示対象と差分を確認し、再度「保存して公開」。未公開の変更が他年度にないことを確認する。公開情報は公開Git履歴に残る。競合時は入力を控え、再読み込みして差分を再適用。
5. Actions で Publish contest が緑になったらトップ・受賞校一覧・詳細を別タブで確認しログアウト。赤ならログを確認し、必要に応じ管理者が直前の公開コミットを revert する。古い下書きも復元される点に注意。
6. 原稿は data/site.json。公開対象以外の下書きは AES-256-GCM で暗号化。DRAFT_KEY は Render のみに保存し、再作成時に引き継ぐ。紛失時は下書きが読めなくなる。仮版ブラウザだけに残る下書きは移行対象外。Render の再起動で再ログインが必要になる。

## 運用上の範囲
原版は source/ の完成版と editor/ の既存UI。node test.mjs && node build.mjs で _site/ を生成する。トップ・受賞一覧・詳細は受賞IDで結合。概要等の追加原稿は関連する詳細ページへの追記。固定の見出し・既存の日程や年度表記は自動置換しないため年度切り替え時は原版も確認する。予定日による自動公開は行わない。旧サイトの参照先と仮写真の掲載条件も切替前に確認する。

## DNS切替（承認まで実施しない）

旧URLは http://www.agri-platform.org/index.html 。変更案は www の CNAME を agri-digital-contest.github.io. に向ける。ルート agri-platform.org は今回の変更対象外。DNS管理者・実施日時・対象範囲は未確定。

www 全体の切替前に /page-contest.html と過年度資料、画像・PDF、旧サイトを参照する新サイト内のリンクを棚卸しし、移設または転送を検証する。/index.html のみを変更する場合は DNS を維持し、現サーバー側で転送する。
1. 旧URLのホスト・パス、管理者、日時、旧DNSのA/AAAA/CNAMEとTTLを記録。メールのMX/TXTは保持する。パスだけの移行はDNSではできない。旧リンクの転送表を用意し、旧サーバーは維持する。
2. 仮URLと編集公開の確認後、組織 Settings → Pages でドメイン検証用TXTを取得・登録し検証。切替時にリポジトリの Settings → Pages → Custom domain へ合意したホスト名を登録。
3. サブドメインなら CNAME を agri-digital-contest.github.io. に設定。ルートなら A を 185.199.108.153、185.199.109.153、185.199.110.153、185.199.111.153 に設定。競合する旧AAAAも確認。ワイルドカードは使わない。
4. DNS応答、証明書、HTTPS強制、トップ、/contest/、詳細、旧リンク、スマホ表示、再公開を確認。障害時は旧DNSを復元し反映を確認後にCustom domainを解除。移行後の編集リンクも更新する。

[GitHub公式DNS手順](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

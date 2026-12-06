# CLAUDE.md

複数のGoogleカレンダーの予定を、ブロック予定として同期するGoogle Apps Script（GAS）。仕様と使い方は README.md を参照。

## 前提
- **シングルソース**：このリポジトリのコードを、会社用・プライベート用など複数のGoogleアカウントのGASプロジェクトにそのままデプロイする。プロジェクトごとに違うのは `consts.js`（と `appsscript.json`）だけ。
- コードを変えるときは、**すべてのプロジェクトで同じコードのまま動くこと**を守る。新しい設定を追加する場合は、未定義・空でも今までどおり動くようにする（例: `typeof FREE_BUSY_KEYS !== 'undefined'`）。
- **パブリックリポジトリ**。メールアドレス、実際のKey、スクリプトIDなど、個人や会社が特定できる情報をコミット・README・PRに書かない。例には `sample01` などのサンプル値を使う。

## 構成
- `files/` がソース。`main.js`（エントリポイント `syncCalendarEvents`）、`processSourceEvents.js`（作成）、`deleteOrphanedEvents.js`（削除）、`libs.js`（除外判定・空き時間情報の取得など）、`consts.js`（設定）。
- `workspace*/` は clasp の作業ディレクトリ（`.gitignore` 対象）。`make deploy` が `files/` からコピーして push する。直接編集しない（`appsscript.json` を除く）。
- GASではすべてのファイルが同じグローバル空間で読み込まれる。関数名・定数名はファイルをまたいで重複させない。

## 設定ファイル（consts.js）の扱い
- `files/consts.js` はサンプル値のテンプレートとしてコミットする。**実際のメールアドレスやKeyを入れた状態でコミットしない**。
- プロジェクトごとの設定は `files/consts_<名前>.js` に置く（`.gitignore` 対象）。
- 変数名と実際の役割が逆なので注意：`SOURCE_CALENDAR_KEY` が**書き込み先**、`DEST_CALENDAR_KEYS` が**読み取り元**。
- 同じメールアドレスには、すべてのプロジェクトで同じKeyを使う（ループ防止の判定に使うため）。

## デプロイ（clasp）
- デプロイは必ず `make` 経由で行う。複数プロジェクトは `ws`・`consts`・`user` で切り替える。
  ```bash
  make clone id=<script_id> ws=workspace_<名前> user=<名前>
  make deploy ws=workspace_<名前> consts=files/consts_<名前>.js user=<名前>
  ```
- 指定なしの `make deploy` は `workspace/` + `files/consts.js` + `default` ユーザー。どのプロジェクトに push するのか、実行前に確認する。
- ログイン中のアカウントは `~/.clasprc.json` の `tokens` のキーで確認できる。2つ目以降のアカウントは `clasp login --user <名前>`。ブラウザ認証が必要なので、ユーザーに `! clasp login --user <名前>` を実行してもらう。
- **既存のプロジェクトに初めてデプロイするときは、clone した中身を確認してから push する**。エディタ上で直接手を加えたコードやファイルが残っていることがある。上書きする前にユーザーに確認し、元のファイルをバックアップする。
- `clasp push` はリモートのファイル構成をローカルに合わせる。作業ディレクトリにないファイルはリモートから消える。
- `make deploy` がコピーするファイルは Makefile に列挙している。`files/` にファイルを追加・削除したら Makefile も更新する。
- `appsscript.json`（タイムゾーン、高度なサービス）は `make deploy` でコピーされない。作業ディレクトリ側を編集する。変更すると `clasp push` が確認を求め、答えられない環境では `Skipping push.` で反映されないので、`clasp --user <名前> push --force` を使う。
- `Script is already up to date.` はリモートが最新という意味。`Skipping push.` は反映されていない。

## 動作確認
- テストフレームワークはない。変更後は最低限 `node --check files/*.js` で構文を確認する。
- ロジックを変えたときは、`CalendarApp`・`Calendar`・`Logger` などをモックして Node で確認する（使い捨てのスクリプトはリポジトリに置かない）。
- 実際の動作確認は、デプロイ後にGASエディタで `syncCalendarEvents` を手動実行し、実行ログと同期先のカレンダーを見てもらう。モックでしか確認していない場合は、そう伝える。
- GASの `Date` はプロジェクトのタイムゾーン（`appsscript.json` の `timeZone`）で動く。日付の区切りや終日判定に影響する。

## 壊してはいけない挙動
- **ループ防止**：同期で作る予定のタイトルは `_<同期元Key>_synced` で終わり、`_<同期先Key>_synced` で終わる予定は同期しない。空き時間情報のみの同期元は、同期先の予定の時間帯を差し引いてからブロックを作る。除外判定・タイトル形式を変えるときは、相互同期でループしないか確認する。
- **誤削除の防止**：`deleteOrphanedEvents` は、同期元から取得できた予定に対応しない同期済みブロックを削除する。同期元の取得に失敗したまま処理を続けると、ブロックがすべて消える。取得失敗は例外にするなど、「空の結果」と「取得失敗」を区別する。
- 削除対象は同期で作った予定だけ（`PRIVATE_PLAN=true` なら `🙅‍♂️ Block_` で始まり `_synced` で終わり、説明欄にハッシュを持つもの）。同期と無関係な予定を消さない。

## README
- 除外条件・設定項目・デプロイ手順・Makefile の引数などを変えたら、**同じ変更で README も更新する**。README と実装がずれないようにする。

## Git
- 作業はブランチを切って行い、main 向けに PR を出す。
- `files/consts.js` にローカルの設定が入っている場合は、コミットに含めない。テンプレートを変更するときは、サンプル値のままの内容だけをコミットする。

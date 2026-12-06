//=============================================================================
//  EmailとKeyのマップ定義
//
// こちらのファイルは各アカウントに合わせて修正を行なった上で使用すること。
// 修正対象：
// - SOURCE_CALENDAR_KEY
// - DEST_CALENDAR_KEYS
// - KEY_EMAIL_PAIRS
// - SYNC_DAYS
// - PRIVATE_PLAN
// - FREE_BUSY_KEYS
//
// ※ 変数名と実際の役割が逆になっているので注意。
//   SOURCE_CALENDAR_KEY が予定を書き込む側、DEST_CALENDAR_KEYS が予定を読み取る側。
// ※ 同じメールアドレスには、すべてのプロジェクトで同じKeyを使うこと（同期のループ防止に使うため）。
//=============================================================================

/**
 * 予定を書き込むカレンダーのKey（変数名はSOURCEだが、実際は書き込み先）
 * @type {string}
 */
const SOURCE_CALENDAR_KEY = 'sample01';

/**
 * 予定を読み取るカレンダーのKey（変数名はDESTだが、実際は読み取り元。複数指定可能）
 * @type {string[]}
 */
const DEST_CALENDAR_KEYS = ['sample02', 'sample03'];

/**
 * 何日分先まで同期をするか
 * @type {number}
 */
const SYNC_DAYS = 30;

/**
 * プライベートプラン設定
 * true: 予定のタイトルや説明を隠してターゲットのカレンダーに予定を作成。タイトルは「🙅‍♂️ Block_xxx_synced」となる。
 * false: タイトルや説明をそのままコピーしてターゲットのカレンダーに予定を作成。
 * @type {boolean}
 */
const PRIVATE_PLAN = true;

/**
 * 空き時間情報のみ共有されているカレンダーのKey
 * ここに含めたカレンダーは、予定のタイトルを使わず、予定ありの時間帯だけで同期する。
 * 高度なサービスのCalendar API（Calendar）を有効にしておく必要がある。
 * @type {string[]}
 */
const FREE_BUSY_KEYS = [];

/**
 * KeyとEmailのマッピング配列
 * 各要素は[key, email]の形式
 * @type {Array<Array<string>>}
 */
const KEY_EMAIL_PAIRS = [
  ['sample01', 'sample-01@sample.com'],
  ['sample02', 'sample-02@sample.com'],
  ['sample03', 'sample-03@sample.com']
];

/**
 * KeyからEmailを取得する関数
 * @param {string} key - キー
 * @return {string|null} - 対応するメールアドレス、見つからない場合はnull
 */
function getEmailByKey(key) {
  for (const [k, email] of KEY_EMAIL_PAIRS) {
    if (k === key) {
      return email;
    }
  }
  return null;
}

/**
 * EmailからKeyを取得する関数
 * @param {string} email - メールアドレス
 * @return {string|null} - 対応するキー、見つからない場合はnull
 */
function getKeyByEmail(email) {
  for (const [key, e] of KEY_EMAIL_PAIRS) {
    if (e === email) {
      return key;
    }
  }
  return null;
}
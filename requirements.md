# 工数・勤怠管理 Web アプリ 要件定義書

## 1. プロジェクト概要

チームメンバーが日々の出退勤・休憩時刻を打刻し、作業内容を日報形式で記録・集計できる個人〜小規模チーム向けの Web アプリケーション。

---

## 2. 技術スタック

| レイヤー | 採用技術 |
|---|---|
| フロントエンド | Next.js 14（App Router）+ TypeScript |
| スタイリング | Tailwind CSS + shadcn/ui |
| 認証 | Firebase Authentication（Google ログインのみ） |
| データベース | Firebase Firestore |
| ホスティング | Vercel |
| エクスポート | xlsx ライブラリ（CSV / Excel 出力） |

---

## 3. ユーザー・認証

- Google アカウントによるソーシャルログインのみサポートする。
- ログインしたユーザーは自動的にアカウントが作成され、各ユーザーのデータは独立して管理される。
- 複数ユーザーが同一アプリを利用できる（マルチユーザー構成）。
- ユーザー間のデータは Firestore セキュリティルールで完全に分離する。
- 管理者機能（ユーザー一覧・他ユーザーのデータ閲覧）は MVP スコープ外とする。

---

## 4. 機能要件

### 4-1. 打刻機能

| 操作 | 説明 |
|---|---|
| 出勤 | ボタン押下で現在時刻を出勤時刻として記録する |
| 退勤 | ボタン押下で現在時刻を退勤時刻として記録する |
| 休憩開始 / 終了 | 休憩の開始・終了時刻を記録し、実労働時間から除外する |
| 手動修正 | 打刻済み時刻を後から手動で修正できる |

- 1 日に打刻できるレコードは 1 件とする。
- 出勤前に退勤・休憩操作はできないよう制御する。
- 打刻状態（未出勤 / 出勤中 / 休憩中 / 退勤済み）をダッシュボードに表示する。

### 4-2. 日報（タスク記録）機能

- 1 日 1 件の日報を作成できる。
- 日報に含める項目：
  - 作業内容（フリーテキスト、複数行可）
  - 備考・メモ（任意）
- 打刻レコードと同日付で紐づける。
- 過去の日報を参照・編集できる。

### 4-3. ダッシュボード

- 当日の打刻状況（出勤時刻・現在の経過時間・ステータス）をリアルタイム表示する。
- 当週・当月のサマリー（総勤務時間・勤務日数）をカード形式で表示する。
- 直近 7 日間の勤務時間を棒グラフで表示する。

### 4-4. レポート・集計機能

表示単位：週次・月次（切り替え可能）

| 集計項目 | 説明 |
|---|---|
| 総工数（時間） | 対象期間の実労働時間合計 |
| 平均勤務時間 | 勤務日ベースの 1 日あたり平均 |
| 勤務日数 | 出勤打刻があった日数 |
| 休憩時間合計 | 対象期間の休憩時間合計 |
| 残業時間（参考） | 1 日 8 時間・週 40 時間を超えた時間数（参考値） |

- 月次カレンダービューで各日の勤務時間・ステータスを一覧表示する。
- 過去月への遡及参照が可能。

### 4-5. エクスポート機能

- 月次データを CSV / Excel（.xlsx）形式でダウンロードできる。
- エクスポート内容：日付・出勤時刻・退勤時刻・休憩時間・実労働時間・作業内容。

---

## 5. 非機能要件

| 項目 | 要件 |
|---|---|
| デバイス対応 | PC メイン（最小幅 1024px）、タブレット考慮（768px〜） |
| UI スタイル | ダッシュボード風・機能的・モダンな配色 |
| レスポンス | 打刻操作は 1 秒以内に完了すること |
| データ保持 | Firestore の標準 SLA に準拠（データ削除機能は MVP 外） |
| セキュリティ | Firestore セキュリティルールで認証済みユーザーのみ自身のデータに読み書き可 |

---

## 6. データモデル（Firestore）

```
users/{userId}
  - email: string
  - displayName: string
  - photoURL: string
  - createdAt: timestamp

attendance/{userId}/records/{date}        # date: "YYYY-MM-DD"
  - date: string
  - clockIn: timestamp | null
  - clockOut: timestamp | null
  - breaks: Array<{ start: timestamp, end: timestamp | null }>
  - status: "not_started" | "working" | "on_break" | "finished"
  - workMinutes: number                   # 実労働時間（分）、退勤時に計算

dailyReports/{userId}/reports/{date}      # date: "YYYY-MM-DD"
  - date: string
  - content: string
  - note: string
  - updatedAt: timestamp
```

---

## 7. 画面一覧

| 画面名 | パス | 説明 |
|---|---|---|
| ログイン | `/login` | Google ログインボタンのみのシンプルな画面 |
| ダッシュボード | `/` | 当日打刻・今週サマリー・直近グラフ |
| 日報入力 | `/report` | 当日の作業内容記録フォーム |
| レポート | `/reports` | 週次・月次集計・カレンダービュー |
| 設定 | `/settings` | プロフィール確認・ログアウト |

---

## 8. MVP スコープ外（将来対応）

- プロジェクト・カテゴリ別の工数管理
- チームメンバー間のデータ共有・管理者ビュー
- 通知・リマインダー機能
- スマートフォン向けネイティブアプリ
- Slack 連携

---

## 9. ディレクトリ構成（推奨）

```
/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # ダッシュボード
│   │   ├── report/page.tsx
│   │   ├── reports/page.tsx
│   │   └── settings/page.tsx
│   └── layout.tsx
├── components/
│   ├── ui/                       # shadcn/ui コンポーネント
│   ├── attendance/               # 打刻関連コンポーネント
│   ├── report/                   # 日報関連コンポーネント
│   └── charts/                   # グラフコンポーネント
├── lib/
│   ├── firebase.ts               # Firebase 初期化
│   ├── firestore/                # Firestore CRUD 関数
│   └── utils/                    # 時間計算ユーティリティ
├── hooks/                        # カスタム React Hooks
├── types/                        # TypeScript 型定義
└── firestore.rules               # Firestore セキュリティルール
```

---

## 10. 環境変数

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

---

## 11. セットアップ手順（Claude Code 向け）

1. `npx create-next-app@latest . --typescript --tailwind --app` で Next.js プロジェクトを初期化する。
2. `npm install firebase` で Firebase SDK をインストールする。
3. `npx shadcn@latest init` で shadcn/ui をセットアップする。
4. `npm install xlsx recharts date-fns` で必要なライブラリをインストールする。
5. Firebase Console でプロジェクトを作成し、Authentication（Google プロバイダ）と Firestore を有効化する。
6. `.env.local` に環境変数を設定する。
7. `firestore.rules` にセキュリティルールを記述してデプロイする。
8. `vercel deploy` で Vercel にデプロイする。

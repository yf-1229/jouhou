import { Link } from 'react-router-dom'
import { TopAppBar } from '@/components/TopAppBar'
import { usePageTitle } from '@/lib/usePageTitle'
import ui from '@/styles/ui.module.css'
import s from './PrivacyPage.module.css'

/**
 * プライバシーポリシー（Issue #42）。
 * 記載内容はコードの実装監査結果に基づく（2026-12-31 時点）。
 * - 学習記録・設定は localStorage にのみ保存し、サーバーへは送信しない
 * - 報告フォームの送信のみサーバー（Cloudflare Pages Functions → D1）へ送る
 * - 外部送信は hCaptcha（報告時のボット判定）と、設定時のみ読み込まれる AdSense のみ
 * - アクセス解析（Google アナリティクス等）は導入していない
 * - アプリ版（Capacitor）: 権限は INTERNET のみ、報告機能はビルド時に無効化（VITE_REPORTS_ENABLED=false）
 *   されており報告送信は発生しない。広告表示は Web 版とアプリ版でコード上の区別はなく、
 *   ビルド時に広告 ID が設定されているかどうかで決まる
 */
export default function PrivacyPage() {
  usePageTitle('プライバシーポリシー')
  return (
    <>
      <TopAppBar title="プライバシーポリシー" backTo="/" />
      <div className={`${ui.page} ${s.page}`}>
        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-intro">
          <p className={s.date}>制定日: 2026-12-31 ｜ 最終改定日: 2026-12-31</p>
          <h2 className={ui.sectionTitle} id="privacy-intro">
            jouhou プライバシーポリシー
          </h2>
          <p className={s.body}>
            jouhou（https://jouhou.branchead.com、以下「本サイト」）は、利用者の個人情報の取扱いについて、以下のとおりプライバシーポリシー（以下「本ポリシー」）を定めます。
            本サイトは branchead が運営しています（運営者情報は<Link to="/settings">設定ページの「このサイトについて」</Link>に掲載しています）。
          </p>
          <p className={s.body}>
            本ポリシーは、Web 版（本サイトの URL）とスマホアプリ版（Android / iOS アプリ）の両方に適用されます。アプリ版は本サイトの Web
            版をもとにしたもので、アプリの権限はインターネット接続のみに限定されており、アプリ版ではビルド時に報告機能が無効化されているため（後述の「1.
            取得する情報」参照）、報告フォームの送信は発生しません。学習記録は Web 版・アプリ版ともに端末内にのみ保存されます。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-collect">
          <h2 className={ui.sectionTitle} id="privacy-collect">
            1. 取得する情報
          </h2>
          <p className={s.body}>
            本サイトでは、アカウント登録やログイン機能は設けていません。取得する情報は以下の2種類です。
          </p>
          <ul className={s.list}>
            <li>
              <strong>お使いのブラウザ（端末）内に保存される学習データ</strong>:
              演習の解答記録・用語の復習記録・実験の体験記録・目標日（試験日）などの学習記録と、テーマ・文字サイズなどの設定は、サーバーへ送信されず、お使いのブラウザの
              localStorage にのみ保存されます（後述の「Cookie・localStorage について」参照）。
            </li>
            <li>
              <strong>報告フォームから送信された内容</strong>:
              演習問題ページの「この問題を報告する」フォームから送信された場合のみ、問題ID・報告の種類・報告内容が本サイトのサーバーへ送信され、データベース（Cloudflare
              D1）に保存されます。アプリ版では報告機能自体が無効化されているため、この送信は発生しません。
            </li>
          </ul>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-purpose">
          <h2 className={ui.sectionTitle} id="privacy-purpose">
            2. 利用目的
          </h2>
          <ul className={s.list}>
            <li>学習記録・設定は、進捗の表示・復習の出題・画面の見た目の維持のためにのみ、お使いの端末内で利用します。</li>
            <li>報告フォームから送信された内容は、問題・解説の誤りや表示崩れを確認・修正するためにのみ利用します。</li>
            <li>
              運営者は、これらの情報（学習記録・報告内容）を広告のパーソナライズやマーケティング目的で利用することはありません。なお、広告スクリプトの読み込み時に第三者である
              Google 側が Cookie 等を用いてパーソナライズ広告を配信する場合があることについては、「4. 広告について」の記載をご確認ください。
            </li>
          </ul>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-thirdparty">
          <h2 className={ui.sectionTitle} id="privacy-thirdparty">
            3. 第三者への提供・外部送信
          </h2>
          <p className={s.body}>本サイトから外部へ送信が発生するのは、以下の場合のみです。</p>
          <ul className={s.list}>
            <li>
              <strong>報告フォームの送信時（hCaptcha）</strong>:
              報告の不正送信を防ぐため、送信時に hCaptcha（hCaptcha 社）によるボット判定を行います。この検証のため、hCaptcha 社のサーバーへトークン検証リクエストが送られます（接続元のIPアドレスが含まれる場合があります）。hCaptcha
              社による情報の取扱いについては、hCaptcha 社のプライバシーポリシーをご確認ください。
            </li>
            <li>
              <strong>広告の読み込み時（Google AdSense）</strong>:
              広告の設定（publisher ID・スロット ID）が行われている場合のみ、ホームページで Google の広告スクリプト（adsbygoogle.js）が読み込まれます（後述の「4. 広告について」参照）。
            </li>
          </ul>
          <p className={s.body}>
            このほか、本サイトのページ上には branchead の他サービス等へのリンクがありますが、リンク先を開かない限り情報は送信されません。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-ads">
          <h2 className={ui.sectionTitle} id="privacy-ads">
            4. 広告について
          </h2>
          <p className={s.body}>
            本サイトは Google AdSense による広告を、ホームページにのみ手動で最大2枠掲載する仕組みです（自動広告は使用していません）。広告スクリプトが実際に読み込まれるのは、運営者が広告の
            ID を設定している場合だけです。ID が未設定の場合、広告スクリプトは一切読み込まれず、branchead の他サービスを紹介する PR 枠が表示されます。
          </p>
          <p className={s.body}>
            広告が読み込まれて表示される場合、第三者である Google が広告の配信・計測のために Cookie 等を使用したり、お使いのブラウザから情報を取得したりすることがあります。Google
            による情報の取扱いについては、Google のプライバシーポリシーおよび「Google がどのようにデータを保護しているか」をご確認ください。
          </p>
          <p className={s.body}>
            なお、広告が実際に表示されるかどうかは、ビルド時に広告の ID が設定されているかどうかで決まります。本サイトのコードでは、Web
            版とアプリ版とで広告表示の扱いを分ける処理はありません。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-cookie">
          <h2 className={ui.sectionTitle} id="privacy-cookie">
            5. Cookie・localStorage について
          </h2>
          <p className={s.body}>本サイトでは、サーバー側で Cookie を発行・利用していません。お使いのブラウザには以下のキーでデータが保存されます。</p>
          <ul className={s.list}>
            <li>
              <code className={ui.mono}>jouhou.store.v1</code> … 学習記録（解答記録・復習状態・用語復習・実験体験・目標日）
            </li>
            <li>
              <code className={ui.mono}>jouhou.settings.v1</code> … 設定（テーマ・文字サイズ）
            </li>
            <li>
              <code className={ui.mono}>jouhou.quiz.later.v1</code> … 「後で解く」にした問題のID
            </li>
          </ul>
          <p className={s.body}>
            これらはすべてお使いの端末内にのみ保存され、本サイトのサーバーへ送信されることはありません。localStorage
            のデータは、ブラウザのサイトデータの削除または<Link to="/settings">設定ページ</Link>の「データを消去する」からいつでも削除できます。削除すると学習記録は失われます（事前に「データを書き出す（エクスポート）」で保存できます）。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-analytics">
          <h2 className={ui.sectionTitle} id="privacy-analytics">
            6. アクセス解析について
          </h2>
          <p className={s.body}>
            本サイトでは、Google アナリティクス等のアクセス解析ツールは導入していません。ページの閲覧状況を計測するために、第三者の解析サービスへ情報を送信することはありません。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-retention">
          <h2 className={ui.sectionTitle} id="privacy-retention">
            7. 保持期間・削除
          </h2>
          <ul className={s.list}>
            <li>
              学習記録・設定など localStorage に保存されるデータは、お使いのブラウザに保存されている間保持されます。ブラウザのサイトデータ削除または設定ページの「データを消去する」で、いつでも削除できます。
            </li>
            <li>
              報告フォームから送信された内容は、Cloudflare D1
              データベースに保存され、問題の改善対応に利用します。現時点では自動削除（保存期間の上限）の仕組みは設けていません。保存された報告の削除を希望される場合は、報告フォームからご連絡ください。
            </li>
          </ul>
          <p className={s.body}>
            なお、本サイトは Cloudflare Pages / Functions
            上で配信されており、一般的なホスティングサービスと同様に、セキュリティや運用のためのアクセスログ（IPアドレス、アクセス日時、リクエストの内容等）が記録される場合があります。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-minors">
          <h2 className={ui.sectionTitle} id="privacy-minors">
            8. 未成年（高校生等）の利用について
          </h2>
          <p className={s.body}>
            本サイトは高校生等の未成年の方の利用を想定しています。学習記録は端末内にのみ保存され、保護者の方の同意なく第三者へ送信されることはありません。広告が表示される場合には、未成年に不適切な広告が表示されにくくなるよう、AdSense
            管理画面でのカテゴリブロック等の設定を運用手順（docs/adsense.md）に基づいて行う方針としています。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-changes">
          <h2 className={ui.sectionTitle} id="privacy-changes">
            9. 本ポリシーの改定
          </h2>
          <p className={s.body}>
            本ポリシーの内容は、法令の変更や本サイトの機能変更に応じて見直すことがあります。改定した場合は、本ページに改定後の内容と最終改定日を掲載します。
          </p>
        </section>

        <section className={`${ui.card} ${ui.cardPad}`} aria-labelledby="privacy-contact">
          <h2 className={ui.sectionTitle} id="privacy-contact">
            10. お問い合わせ
          </h2>
          <p className={s.body}>
            本ポリシーや個人情報の取扱いに関するお問い合わせは、演習問題ページの「この問題を報告する」報告フォーム、または
            <a href="https://branchead.com" target="_blank" rel="noopener noreferrer">
              branchead サイト
            </a>
            から運営者（branchead）までご連絡ください。
          </p>
        </section>
      </div>
    </>
  )
}

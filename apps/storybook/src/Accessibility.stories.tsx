import type { Meta, StoryObj } from '@storybook/react-vite';
import { Page, Section } from './Page';
import {
  contrastRatio,
  semanticTokens,
  tokenByName,
  tokensWithBackground,
  type TokenInfo,
} from './tokens';

const meta = {
  title: 'アクセシビリティの基準',
  parameters: { docs: { disable: true } },
} satisfies Meta;
export default meta;

const CRITERIA = [
  [
    '1.4.3（AA）',
    '文字は 4.5:1 以上',
    '表の中の補足（text-muted）・状態の文字（status-*-text）。想定する背景ごとにテストで確認',
  ],
  [
    '1.4.6（AAA・本文だけ）',
    '本文は 7:1 以上',
    'text-primary・text-secondary・text-strong。surface-subtle の上の本文は text-strong 以上',
  ],
  [
    '1.4.11（AA）',
    'アイコン・線・部品の境界は 3:1 以上',
    'border-control・action-focus-ring・選択中の下線・印（action-selected-text）・status-*-solid・グラフの系列の色（data-categorical-*）と量の 3〜5 番。飾りの線（border-subtle・default・strong）は対象外。量・差の背景に近い段階は値をラベル・表でも示す',
  ],
  [
    '1.4.3 の注意（塗りの上の反転の文字）',
    '反転の文字（text-inverse。light では白、dark では黒に近い色）を載せてよい塗りは、操作の塗り（action-primary・action-danger の default・hover・active）と、status の solid では danger-solid だけ',
    'light では success-solid・warning-solid は白い文字が 4.5:1 に届かない（比は下の「塗りの上の反転の文字」で、ツールバーで選んだテーマの値で計算して表示）。caution-solid は 4.5:1 を超えるが、黄の塗りに白い文字は読みにくいので載せない（text-inverse の想定する背景に入れていない）。どれもアイコンと線用で、文字は status-*-text を使う',
  ],
  [
    '1.4.8 の一部（AAA）',
    '本文の行間は 1.5 倍以上',
    'line-height-body（1.5）。xs・sm に対の行間は短い文字用で、段落には使わない',
  ],
  [
    '2.4.13（AAA）',
    'フォーカスの枠は 2px 以上で、フォーカスの有無で同じ画素が 3:1 以上変わる',
    'size-focus-ring-width・color-action-focus-ring',
  ],
  [
    '2.3.3（AAA）',
    '動きを減らす設定では動きをなくす',
    'motion-duration-*。prefers-reduced-motion: reduce のとき 0.01ms（0ms だと transitionend が発火しない）',
  ],
  ['2.5.5（AAA・一部）', '押せる部品は 44px 以上', 'size-target-default（44px）'],
  ['2.5.8（AA）', '密な操作でも 24px 以上', 'size-target-min（24px）'],
  [
    '1.4.1（A）',
    '色だけで意味を伝えない',
    '注意（caution）と警告（warning）、成功・エラー（success / danger）は文言・アイコンを添える。グラフの系列には凡例か系列名のラベルを添える。選択中（action-selected）は aria-pressed・aria-selected と、action-selected-text の色の下線・印を添える（塗りや太字だけで示さない）',
  ],
] as const;

function ContrastRow({ fg, bg }: { fg: TokenInfo; bg: TokenInfo }) {
  const ratio = fg.hex && bg.hex ? contrastRatio(fg.hex, bg.hex) : 0;
  const min = fg.minContrast ?? 4.5;
  const ok = ratio >= min;
  return (
    <div className="kd-card">
      <div className="kd-name">{fg.name}</div>
      <div className="kd-value">on {bg.name}</div>
      <div
        className="kd-value"
        style={{ color: ok ? undefined : 'var(--ds-color-status-danger-text)' }}
      >
        {ratio.toFixed(2)}:1（基準 {min}:1） {ok ? '○ 満たす' : '× 届かない'}
      </div>
      <p
        className="kd-sample"
        style={{
          background: `var(${bg.cssVar})`,
          color: `var(${fg.cssVar})`,
          borderColor:
            fg.name.includes('-solid') || fg.name.includes('border')
              ? `var(${fg.cssVar})`
              : undefined,
        }}
      >
        プロフィールを更新しました
      </p>
    </div>
  );
}

export const Standards: StoryObj = {
  name: 'アクセシビリティの基準',
  render: () => {
    const rows = tokensWithBackground().flatMap((fg) =>
      fg.on
        .map((name) => ({ fg, bg: tokenByName(name) }))
        .filter((r): r is { fg: TokenInfo; bg: TokenInfo } => Boolean(r.bg)),
    );
    const inverse = tokenByName('color-text-inverse');
    // 反転の文字を載せうる塗り: status の solid と、操作の塗り。フォーカスの輪と選択中（selected）は反転の文字を載せる塗りではないので除く（除く側を列挙し、操作の塗りを足したときに表から漏れないようにする）
    const notInverseFill = ['color-action-focus-', 'color-action-selected-'];
    const solidRows = [
      ...semanticTokens('color-status-').filter((t) => t.name.endsWith('-solid')),
      ...semanticTokens('color-action-').filter(
        (t) => !notInverseFill.some((prefix) => t.name.startsWith(prefix)),
      ),
    ]
      .filter((t) => t.hex && inverse?.hex)
      .map((solid) => ({
        solid,
        ratio: contrastRatio(inverse!.hex!, solid.hex!),
        // 載せてよいかは text-inverse の想定する背景（on）で決まる。比だけで判定しない
        allowed: inverse!.on.includes(solid.name),
      }));
    return (
      <Page
        title="アクセシビリティの基準"
        lead="目標は「WCAG 2.2 の AA をすべて＋選んだ AAA の項目」です。トークンで決められるものは、値とテストで守ります。"
      >
        <Section title="基準とトークン">
          <div className="kd-grid">
            {CRITERIA.map(([id, rule, how]) => (
              <div className="kd-card" key={id}>
                <div className="kd-name">{id}</div>
                <div>{rule}</div>
                <p className="kd-desc">{how}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="コントラストの実測"
          note="想定する背景ごとの比（ツールバーで選んだテーマの値を、tokens.ts と同じ hex にして計算）。同じ計算を `pnpm test` が確かめます。text-disabled は無効の部品と飾り専用で対象外です。"
        >
          <div className="kd-grid">
            {rows.map(({ fg, bg }) => (
              <ContrastRow key={`${fg.name}-${bg.name}`} fg={fg} bg={bg} />
            ))}
          </div>
        </Section>

        <Section
          title="塗りの上の反転の文字（1.4.3）"
          note="text-inverse と、status の solid・操作の塗り（action）の比を、tokens.meta.json の値から計算して表示します（色を変えると自動で変わります）。4.5:1 に届かない塗りには反転の文字を載せません。載せてよいかは text-inverse の想定する背景で決まり、テーマで変えません（dark ではどの塗りも比が足りますが、light で足りない塗りや caution-solid には載せません）。"
        >
          <div className="kd-grid">
            {solidRows.map(({ solid, ratio, allowed }) => (
              <div className="kd-card" key={solid.name}>
                <div className="kd-name">{solid.name}</div>
                <div
                  className="kd-value"
                  style={{ color: allowed ? undefined : 'var(--ds-color-status-danger-text)' }}
                >
                  反転の文字との比 {ratio.toFixed(2)}:1{' '}
                  {allowed
                    ? '○ 載せてよい'
                    : `× 載せない${ratio < 4.5 ? '（4.5:1 未満）' : '（text-inverse の背景に入っていない）'}`}
                </div>
                <p
                  className="kd-sample"
                  style={{
                    background: `var(${solid.cssVar})`,
                    color: 'var(--ds-color-text-inverse)',
                  }}
                >
                  プロフィールを更新しました
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="色だけで区別しない（1.4.1）"
          note="注意（黄）と警告（橙）は、見出しと文言を必ず添えます。"
        >
          <div className="kd-grid">
            {(
              [
                ['caution', '注意', '決算発表が近づいています'],
                ['warning', '警告', '高値圏です。買い増しは慎重に'],
              ] as const
            ).map(([id, label, text]) => (
              <p
                key={id}
                className="kd-sample"
                style={{
                  color: `var(--ds-color-status-${id}-text)`,
                  background: `var(--ds-color-status-${id}-bg)`,
                  borderColor: `var(--ds-color-status-${id}-border)`,
                }}
              >
                <strong>
                  {id === 'caution' ? '△ ' : '▲ '}
                  {label}
                </strong>
                <br />
                {text}
              </p>
            ))}
          </div>
        </Section>

        <Section title="フォーカスの枠・押せる大きさ・動き">
          <div className="kd-grid">
            <div className="kd-card">
              <div className="kd-name">size-focus-ring-width / color-action-focus-ring</div>
              <button
                type="button"
                className="kd-demo-button"
                style={{
                  outline:
                    'var(--ds-size-focus-ring-width) solid var(--ds-color-action-focus-ring)',
                  outlineOffset: 'var(--ds-size-focus-ring-offset)',
                }}
              >
                フォーカス中の見本
              </button>
              <p className="kd-desc">枠は 2px、色は周りの背景に対して 3:1 以上</p>
            </div>
            <div className="kd-card">
              <div className="kd-name">size-target-default / size-target-min</div>
              <div style={{ display: 'flex', gap: 'var(--ds-space-3)', alignItems: 'center' }}>
                <div
                  className="kd-target"
                  style={{
                    width: 'var(--ds-size-target-default)',
                    height: 'var(--ds-size-target-default)',
                  }}
                >
                  44
                </div>
                <div
                  className="kd-target"
                  style={{
                    width: 'var(--ds-size-target-min)',
                    height: 'var(--ds-size-target-min)',
                  }}
                >
                  24
                </div>
              </div>
              <p className="kd-desc">既定 44px。表の中など密な操作でも 24px 未満にしない</p>
            </div>
            <div className="kd-card">
              <div className="kd-name">motion-duration-fast / normal / slow</div>
              <div className="kd-motion" />
              <p className="kd-desc">
                0.1・0.2・0.3 秒（Tailwind では duration-fast・duration-normal・duration-slow）。OS
                で「視差効果を減らす」を選んでいると 0.01ms（見た目は 0 と同じで、transitionend
                は発火します）になります。上の四角に触れると動きます
              </p>
            </div>
          </div>
        </Section>
      </Page>
    );
  },
};
